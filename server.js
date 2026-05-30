const express = require('express');
const path = require('path');
const { initDb } = require('./database');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));

const PORT = process.env.PORT || 3000;

initDb().then(() => {
  app.listen(PORT, () => console.log(`ShopAlpha running at http://localhost:${PORT}`));
}).catch(err => { console.error('DB init failed:', err); process.exit(1); });
