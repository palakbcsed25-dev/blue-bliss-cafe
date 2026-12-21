const express = require('express');
const { db } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const PHONE_REGEX = /^\d{10}$/;

router.post('/', authenticateToken, (req, res) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const deliveryAddress = String(req.body.delivery_address || '').trim();
    const customerPhone = String(req.body.customer_phone || '').trim();
    const customerName = String(req.body.customer_name || req.user.name || '').trim();
    const offerCode = String(req.body.offer_code || '').trim().toUpperCase();
    const notes = String(req.body.notes || '').trim();

    if (items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }
    if (customerName.length < 2) {
      return res.status(400).json({ error: 'Customer name is required.' });
    }
    if (!PHONE_REGEX.test(customerPhone)) {
      return res.status(400).json({ error: 'Contact number must be exactly 10 digits.' });
    }
    if (deliveryAddress.length < 5) {
      return res.status(400).json({ error: 'Delivery address is required.' });
    }

    const userRow = db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.user.id);
    if (!userRow) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    let subtotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ error: 'Invalid item quantity.' });
      }
      const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_available = 1').get(productId);
      if (!product) {
        return res.status(400).json({ error: `Item is no longer available.` });
      }

      const effectivePrice = Number(
        (product.price * (1 - (product.discount_percent || 0) / 100)).toFixed(2)
      );
      const lineTotal = Number((effectivePrice * quantity).toFixed(2));
      subtotal = Number((subtotal + lineTotal).toFixed(2));

      verifiedItems.push({
        product_id: product.id,
        product_name: product.name,
        product_price: effectivePrice,
        quantity,
        line_total: lineTotal
      });
    }

    let discountAmount = 0;
    let appliedOfferCode = '';
    if (offerCode) {
      const offer = db.prepare('SELECT * FROM offers WHERE UPPER(code) = ? AND is_active = 1').get(offerCode);
      if (!offer) {
        return res.status(400).json({ error: 'Invalid or expired offer code.' });
      }
      if (subtotal < offer.min_order_amount) {
        return res.status(400).json({
          error: `Offer ${offer.code} requires a minimum subtotal of $${Number(offer.min_order_amount).toFixed(2)}.`
        });
      }
      discountAmount = Number(((subtotal * offer.discount_percent) / 100).toFixed(2));
      appliedOfferCode = offer.code;
    }

    const totalAmount = Number(Math.max(0, subtotal - discountAmount).toFixed(2));

    db.exec('BEGIN');
    try {
      const orderResult = db.prepare(`
        INSERT INTO orders (
          user_id, customer_name, customer_email, customer_phone,
          delivery_address, subtotal, discount_amount, offer_code,
          total_amount, payment_method, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Cash on Delivery', 'Pending', ?)
      `).run(
        req.user.id,
        customerName,
        userRow.email,
        customerPhone,
        deliveryAddress,
        subtotal,
        discountAmount,
        appliedOfferCode,
        totalAmount,
        notes
      );

      const orderId = Number(orderResult.lastInsertRowid);
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, product_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      for (const v of verifiedItems) {
        insertItem.run(orderId, v.product_id, v.product_name, v.product_price, v.quantity, v.line_total);
      }

      db.exec('COMMIT');

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      res.status(201).json({ order: { ...order, items: orderItems } });
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }
  } catch (err) {
    res.status(500).json({ error: 'Could not place order. Please try again.' });
  }
});

router.get('/my', authenticateToken, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

  const enriched = orders.map(order => ({
    ...order,
    items: itemStmt.all(order.id)
  }));

  res.json({ orders: enriched });
});

module.exports = router;
