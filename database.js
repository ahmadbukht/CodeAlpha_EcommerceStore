const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'store.db');
let _db = null;

function save() {
  if (!_db) return;
  fs.writeFileSync(DB_PATH, Buffer.from(_db.export()));
}

// Provides a better-sqlite3-like synchronous API on top of sql.js
const db = {
  prepare(sql) {
    return {
      get(...params) {
        const stmt = _db.prepare(sql);
        try {
          if (params.length) stmt.bind(params.flat());
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally { stmt.free(); }
      },
      all(...params) {
        const rows = [];
        const stmt = _db.prepare(sql);
        try {
          if (params.length) stmt.bind(params.flat());
          while (stmt.step()) rows.push(stmt.getAsObject());
          return rows;
        } finally { stmt.free(); }
      },
      run(...params) {
        _db.run(sql, params.length ? params.flat() : null);
        const meta = _db.exec('SELECT last_insert_rowid(), changes()')[0];
        save();
        return { lastInsertRowid: meta?.values[0][0] ?? 0, changes: meta?.values[0][1] ?? 0 };
      }
    };
  },

  exec(sql) {
    _db.exec(sql);
    save();
  },

  transaction(fn) {
    return (...args) => {
      _db.run('BEGIN');
      try {
        const result = fn(...args);
        _db.run('COMMIT');
        save();
        return result;
      } catch (e) {
        try { _db.run('ROLLBACK'); } catch {}
        throw e;
      }
    };
  }
};

async function initDb() {
  const SQL = await initSqlJs();
  _db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  _db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      category TEXT,
      stock INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(user_id, product_id)
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT DEFAULT 'processing',
      shipping_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL
    );
  `);

  // Seed products if empty
  const count = _db.exec('SELECT COUNT(*) as c FROM products')[0]?.values[0][0] ?? 0;
  if (count === 0) {
    [
      ['Wireless Headphones', 'Premium noise-cancelling headphones with 30h battery life and crystal-clear audio.', 89.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=400&fit=crop&auto=format', 'Electronics', 50],
      ['Smart Watch Pro', 'Feature-rich smartwatch with health tracking, GPS, and 5-day battery life.', 199.99, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=400&fit=crop&auto=format', 'Electronics', 30],
      ['Portable Bluetooth Speaker', 'Waterproof 360° speaker with deep bass and 24h playtime.', 59.99, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&h=400&fit=crop&auto=format', 'Electronics', 45],
      ['Mechanical Keyboard', 'RGB backlit mechanical keyboard with tactile switches for gaming and typing.', 129.99, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&h=400&fit=crop&auto=format', 'Electronics', 25],
      ['USB-C Hub 7-in-1', 'Multi-port USB-C hub with 4K HDMI, SD card reader, and 100W PD charging.', 49.99, 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&h=400&fit=crop&auto=format', 'Electronics', 70],
      ['Classic Cotton T-Shirt', 'Premium 100% cotton t-shirt. Comfortable all-day wear in multiple colors.', 24.99, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&h=400&fit=crop&auto=format', 'Clothing', 200],
      ['Slim Fit Denim Jacket', 'Stylish slim-fit denim jacket perfect for casual and semi-formal looks.', 79.99, 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600&h=400&fit=crop&auto=format', 'Clothing', 75],
      ['Running Sneakers', 'Lightweight sneakers with responsive cushioning, ideal for daily running.', 119.99, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=400&fit=crop&auto=format', 'Clothing', 60],
      ['Leather Bifold Wallet', 'Genuine leather wallet with RFID blocking and multiple card slots.', 34.99, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&h=400&fit=crop&auto=format', 'Clothing', 100],
      ['Clean Code Book', 'A handbook of agile software craftsmanship by Robert C. Martin.', 34.99, 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&h=400&fit=crop&auto=format', 'Books', 150],
      ['Atomic Habits', 'An easy and proven way to build good habits and break bad ones.', 22.99, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&h=400&fit=crop&auto=format', 'Books', 180],
      ['Yoga Mat Premium', 'Non-slip eco-friendly yoga mat with alignment lines, 6mm thickness.', 44.99, 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&h=400&fit=crop&auto=format', 'Sports', 80],
      ['Insulated Water Bottle', 'Double-wall stainless steel bottle — cold 24h, hot 12h.', 29.99, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&h=400&fit=crop&auto=format', 'Sports', 150],
      ['Resistance Bands Set', 'Set of 5 resistance bands for strength training and physical therapy.', 19.99, 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&h=400&fit=crop&auto=format', 'Sports', 200],
      ['Adjustable Dumbbells', 'Space-saving adjustable dumbbells, 5 to 52.5 lbs each.', 299.99, 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600&h=400&fit=crop&auto=format', 'Sports', 20],
    ].forEach(([name, desc, price, img, cat, stock]) => {
      _db.run(
        'INSERT INTO products (name, description, price, image_url, category, stock) VALUES (?, ?, ?, ?, ?, ?)',
        [name, desc, price, img, cat, stock]
      );
    });
    save();
  }

  return db;
}

module.exports = { initDb, db };
