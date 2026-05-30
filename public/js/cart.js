let cartItems = [];

async function loadCart() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; return; }

  const res = await authFetch('/api/cart');
  cartItems = await res.json();
  renderCart();
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const summaryEl = document.getElementById('cart-summary');

  if (!cartItems.length) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-shopping-cart"></i>
        <h3>Your cart is empty</h3>
        <p>Browse our products and add something you like!</p>
        <a href="/" class="btn btn-primary">Continue Shopping</a>
      </div>`;
    summaryEl.innerHTML = '';
    return;
  }

  container.innerHTML = cartItems.map(item => `
    <div class="cart-item" id="cart-item-${item.id}">
      <div class="cart-item-img">
        <img src="${item.image_url}" alt="${item.name}">
      </div>
      <div class="cart-item-info">
        <h3>${item.name}</h3>
        <p class="item-category">${item.category}</p>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeQty(${item.id}, ${item.quantity - 1})">−</button>
          <span class="qty-display">${item.quantity}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, ${item.quantity + 1})" ${item.quantity >= item.stock ? 'disabled style="opacity:0.4"' : ''}>+</button>
          <button class="btn btn-danger btn-sm" onclick="removeItem(${item.id})"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      <div class="item-price">${formatPrice(item.price * item.quantity)}</div>
    </div>
  `).join('');

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 0 ? (subtotal > 100 ? 0 : 9.99) : 0;
  const total = subtotal + shipping;

  summaryEl.innerHTML = `
    <div class="cart-summary">
      <h3>Order Summary</h3>
      <div class="summary-row"><span>Subtotal (${cartItems.reduce((s,i)=>s+i.quantity,0)} items)</span><span>${formatPrice(subtotal)}</span></div>
      <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:var(--success)">FREE</span>' : formatPrice(shipping)}</span></div>
      ${shipping > 0 ? `<div class="summary-row" style="font-size:0.78rem;color:var(--success)"><span>Add $${formatPrice(100-subtotal)} more for free shipping</span></div>` : ''}
      <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>
      <a href="/checkout.html" class="btn btn-primary btn-full" style="margin-top:14px"><i class="fas fa-lock"></i> Proceed to Checkout</a>
      <a href="/" class="btn btn-outline btn-full" style="margin-top:10px">Continue Shopping</a>
    </div>`;
}

async function changeQty(id, newQty) {
  if (newQty <= 0) { removeItem(id); return; }
  const res = await authFetch(`/api/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity: newQty }) });
  if (res.ok) { const item = cartItems.find(i => i.id === id); if (item) item.quantity = newQty; renderCart(); updateCartCount(); }
}

async function removeItem(id) {
  const res = await authFetch(`/api/cart/${id}`, { method: 'DELETE' });
  if (res.ok) { cartItems = cartItems.filter(i => i.id !== id); renderCart(); updateCartCount(); showToast('Item removed', 'info'); }
}

document.addEventListener('DOMContentLoaded', loadCart);
