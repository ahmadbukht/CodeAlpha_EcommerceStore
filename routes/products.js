const express = require('express');
const { db } = require('../database');
const router = express.Router();

router.get('/categories', (req, res) => {
  const cats = db.prepare('SELECT DISTINCT category FROM products ORDER BY category').all();
  res.json(cats.map(c => c.category));
});

router.get('/', (req, res) => {
  const { category, search, sort } = req.query;
  let q = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category && category !== 'All') { q += ' AND category = ?'; params.push(category); }
  if (search) { q += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (sort === 'price-asc') q += ' ORDER BY price ASC';
  else if (sort === 'price-desc') q += ' ORDER BY price DESC';
  else q += ' ORDER BY id ASC';

  res.json(db.prepare(q).all(...params));
});

router.get('/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

module.exports = router;
