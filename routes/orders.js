const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
  const orders = db.prepare(`
    SELECT o.id, o.total_amount, o.status, o.shipping_address, o.created_at
    FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC
  `).all(req.user.id);

  const result = orders.map(o => ({
    ...o,
    items: db.prepare(`
      SELECT product_name, quantity, price FROM order_items WHERE order_id = ?
    `).all(o.id)
  }));

  res.json(result);
});

router.post('/', authenticateToken, (req, res) => {
  const { shipping_address } = req.body;
  if (!shipping_address) return res.status(400).json({ error: 'Shipping address is required' });

  const cartItems = db.prepare(`
    SELECT c.quantity, p.id as product_id, p.name, p.price, p.stock
    FROM cart c JOIN products p ON c.product_id = p.id WHERE c.user_id = ?
  `).all(req.user.id);

  if (cartItems.length === 0) return res.status(400).json({ error: 'Cart is empty' });

  for (const item of cartItems) {
    if (item.stock < item.quantity)
      return res.status(400).json({ error: `Insufficient stock for "${item.name}"` });
  }

  const total = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const createOrder = db.transaction(() => {
    const { lastInsertRowid: orderId } = db.prepare(
      'INSERT INTO orders (user_id, total_amount, status, shipping_address) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, total, 'processing', shipping_address);

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, product_name, quantity, price) VALUES (?, ?, ?, ?, ?)'
    );
    for (const item of cartItems) {
      insertItem.run(orderId, item.product_id, item.name, item.quantity, item.price);
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product_id);
    }
    db.prepare('DELETE FROM cart WHERE user_id = ?').run(req.user.id);
    return orderId;
  });

  try {
    const orderId = createOrder();
    res.status(201).json({ message: 'Order placed successfully!', orderId });
  } catch {
    res.status(500).json({ error: 'Failed to place order' });
  }
});

module.exports = router;
