const express = require('express');
const { db } = require('../db/database');

const router = express.Router();

router.get('/categories', (_req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY id ASC').all();
  res.json({ categories });
});

router.get('/products', (req, res) => {
  const { category_id, search, popular } = req.query;
  let query = `
    SELECT p.*, c.name AS category_name
    FROM products p
    JOIN categories c ON p.category_id = c.id
    WHERE p.is_available = 1
  `;
  const params = [];

  if (category_id && category_id !== 'all') {
    query += ' AND p.category_id = ?';
    params.push(Number(category_id));
  }

  if (popular === 'true' || popular === '1') {
    query += ' AND p.is_popular = 1';
  }

  if (search && String(search).trim()) {
    query += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)';
    const term = `%${String(search).trim().toLowerCase()}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY p.is_popular DESC, p.id ASC';
  const products = db.prepare(query).all(...params);
  res.json({ products });
});

router.get('/offers', (_req, res) => {
  const offers = db.prepare('SELECT * FROM offers WHERE is_active = 1 ORDER BY id DESC').all();
  res.json({ offers });
});

router.post('/offers/validate', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);

  if (!code) {
    return res.status(400).json({ error: 'Please enter a promo code.' });
  }

  const offer = db.prepare('SELECT * FROM offers WHERE UPPER(code) = ? AND is_active = 1').get(code);
  if (!offer) {
    return res.status(404).json({ error: 'Invalid or expired offer code.' });
  }

  if (subtotal < offer.min_order_amount) {
    return res.status(400).json({
      error: `Minimum order of $${Number(offer.min_order_amount).toFixed(2)} required for code ${offer.code}.`
    });
  }

  const discountAmount = Number(((subtotal * offer.discount_percent) / 100).toFixed(2));
  res.json({ offer, discountAmount });
});

router.get('/reviews', (_req, res) => {
  const reviews = db.prepare('SELECT * FROM reviews ORDER BY id DESC LIMIT 12').all();
  res.json({ reviews });
});

router.post('/reviews', (req, res) => {
  const customerName = String(req.body.customer_name || '').trim();
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();

  if (customerName.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (comment.length < 5) {
    return res.status(400).json({ error: 'Please write a short review.' });
  }

  const result = db.prepare('INSERT INTO reviews (customer_name, rating, comment) VALUES (?, ?, ?)').run(customerName, rating, comment);
  const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ review });
});

module.exports = router;
