const express = require('express');
const { db } = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(authenticateToken, requireAdmin);

const VALID_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];

// Dashboard Summary Stats
router.get('/stats', (_req, res) => {
  const totalOrders = db.prepare('SELECT COUNT(*) AS count FROM orders').get().count;
  const pendingOrders = db.prepare("SELECT COUNT(*) AS count FROM orders WHERE status = 'Pending'").get().count;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total_amount), 0) AS sum FROM orders WHERE status != 'Cancelled'").get().sum;
  const totalCustomers = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'").get().count;
  const totalProducts = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  const totalCategories = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  const activeOffers = db.prepare('SELECT COUNT(*) AS count FROM offers WHERE is_active = 1').get().count;

  res.json({
    stats: {
      totalOrders,
      pendingOrders,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalCustomers,
      totalProducts,
      totalCategories,
      activeOffers
    }
  });
});

// Image Upload
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }
  res.json({ imageUrl: `/uploads/${req.file.filename}` });
});

// Categories CRUD
router.get('/categories', (_req, res) => {
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.id ASC
  `).all();
  res.json({ categories });
});

router.post('/categories', (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const imageUrl = String(req.body.image_url || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Category name must be at least 2 characters.' });
  }

  try {
    const result = db.prepare('INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)').run(name, description, imageUrl);
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ category });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Category with this name already exists.' });
    }
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

router.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const imageUrl = String(req.body.image_url || '').trim();

  if (name.length < 2) {
    return res.status(400).json({ error: 'Category name must be at least 2 characters.' });
  }

  try {
    const info = db.prepare('UPDATE categories SET name = ?, description = ?, image_url = ? WHERE id = ?').run(name, description, imageUrl, id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Category not found.' });
    }
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    res.json({ category });
  } catch (err) {
    res.status(400).json({ error: 'Could not update category (name may already exist).' });
  }
});

router.delete('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Category not found.' });
  }
  res.json({ deleted: true });
});

// Products CRUD
router.get('/products', (_req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    ORDER BY p.id DESC
  `).all();
  res.json({ products });
});

router.post('/products', (req, res) => {
  const categoryId = Number(req.body.category_id);
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const price = Number(req.body.price);
  const discountPercent = Number(req.body.discount_percent || 0);
  const imageUrl = String(req.body.image_url || '').trim();
  const isPopular = req.body.is_popular ? 1 : 0;
  const isAvailable = req.body.is_available === false || req.body.is_available === 0 ? 0 : 1;

  if (!categoryId || !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
    return res.status(400).json({ error: 'Valid category is required.' });
  }
  if (name.length < 2) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  if (!Number.isFinite(price) || price <= 0) {
    return res.status(400).json({ error: 'Price must be greater than 0.' });
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 90) {
    return res.status(400).json({ error: 'Discount must be between 0% and 90%.' });
  }

  const result = db.prepare(`
    INSERT INTO products (category_id, name, description, price, discount_percent, image_url, is_popular, is_available)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(categoryId, name, description, price, discountPercent, imageUrl, isPopular, isAvailable);

  const product = db.prepare(`
    SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?
  `).get(Number(result.lastInsertRowid));
  res.status(201).json({ product });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const categoryId = Number(req.body.category_id);
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const price = Number(req.body.price);
  const discountPercent = Number(req.body.discount_percent || 0);
  const imageUrl = String(req.body.image_url || '').trim();
  const isPopular = req.body.is_popular ? 1 : 0;
  const isAvailable = req.body.is_available === false || req.body.is_available === 0 ? 0 : 1;

  if (!categoryId || !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
    return res.status(400).json({ error: 'Valid category is required.' });
  }
  if (name.length < 2) {
    return res.status(400).json({ error: 'Product name is required.' });
  }
  if (!Number.isFinite(price) || price <= 0) {
    return res.status(400).json({ error: 'Price must be greater than 0.' });
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 90) {
    return res.status(400).json({ error: 'Discount must be between 0% and 90%.' });
  }

  const info = db.prepare(`
    UPDATE products
    SET category_id = ?, name = ?, description = ?, price = ?, discount_percent = ?, image_url = ?, is_popular = ?, is_available = ?
    WHERE id = ?
  `).run(categoryId, name, description, price, discountPercent, imageUrl, isPopular, isAvailable, id);

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = db.prepare(`
    SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?
  `).get(id);
  res.json({ product });
});

router.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.json({ deleted: true });
});

// Offers CRUD
router.get('/offers', (_req, res) => {
  const offers = db.prepare('SELECT * FROM offers ORDER BY id DESC').all();
  res.json({ offers });
});

router.post('/offers', (req, res) => {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const code = String(req.body.code || '').trim().toUpperCase();
  const discountPercent = Number(req.body.discount_percent);
  const minOrderAmount = Number(req.body.min_order_amount || 0);
  const validUntil = String(req.body.valid_until || '2027-12-31').trim();
  const isActive = req.body.is_active === false || req.body.is_active === 0 ? 0 : 1;

  if (title.length < 2 || code.length < 3) {
    return res.status(400).json({ error: 'Offer title and code (min 3 chars) are required.' });
  }
  if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 90) {
    return res.status(400).json({ error: 'Discount percent must be between 1 and 90.' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO offers (title, description, code, discount_percent, min_order_amount, is_active, valid_until)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(title, description, code, discountPercent, minOrderAmount, isActive, validUntil);

    const offer = db.prepare('SELECT * FROM offers WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ offer });
  } catch (err) {
    res.status(409).json({ error: 'Offer code already exists.' });
  }
});

router.put('/offers/:id', (req, res) => {
  const id = Number(req.params.id);
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const code = String(req.body.code || '').trim().toUpperCase();
  const discountPercent = Number(req.body.discount_percent);
  const minOrderAmount = Number(req.body.min_order_amount || 0);
  const validUntil = String(req.body.valid_until || '2027-12-31').trim();
  const isActive = req.body.is_active === false || req.body.is_active === 0 ? 0 : 1;

  const info = db.prepare(`
    UPDATE offers
    SET title = ?, description = ?, code = ?, discount_percent = ?, min_order_amount = ?, is_active = ?, valid_until = ?
    WHERE id = ?
  `).run(title, description, code, discountPercent, minOrderAmount, isActive, validUntil, id);

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Offer not found.' });
  }
  const offer = db.prepare('SELECT * FROM offers WHERE id = ?').get(id);
  res.json({ offer });
});

router.delete('/offers/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM offers WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Offer not found.' });
  }
  res.json({ deleted: true });
});

// Customers
router.get('/customers', (_req, res) => {
  const customers = db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.address, u.created_at,
           COUNT(o.id) AS order_count,
           COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.id DESC
  `).all();
  res.json({ customers });
});

// Orders Management
router.get('/orders', (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map(o => ({ ...o, items: itemStmt.all(o.id) }));
  res.json({ orders: enriched });
});

router.patch('/orders/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body.status || '').trim();

  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }

  const info = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  res.json({ order });
});

// Contact Messages
router.get('/messages', (_req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all();
  res.json({ messages });
});

module.exports = router;
