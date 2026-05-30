async function loadCheckoutSummary() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; return; }

  const res = await authFetch('/api/cart');
  const items = await res.json();

  if (!items.length) { window.location.href = '/cart.html'; return; }

  const container = document.getElementById('order-items');
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 100 ? 0 : 9.99;
  const total = subtotal + shipping;

  container.innerHTML = items.map(i => `
    <div class="order-summary-item">
      <span>${i.name} × ${i.quantity}</span>
      <span>${formatPrice(i.price * i.quantity)}</span>
    </div>
  `).join('') + `
    <div class="order-summary-item"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
    <div class="order-summary-item" style="font-weight:800;color:var(--primary)"><span>Total</span><span>${formatPrice(total)}</span></div>
  `;
}

async function placeOrder(e) {
  e.preventDefault();
  const errEl = document.getElementById('error-msg');
  errEl.classList.remove('show');

  const address = [
    document.getElementById('name').value,
    document.getElementById('address').value,
    document.getElementById('city').value,
    document.getElementById('zip').value,
    document.getElementById('country').value
  ].filter(Boolean).join(', ');

  const btn = document.getElementById('place-order-btn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2px;display:inline-block;vertical-align:middle;margin-right:8px"></div> Placing Order...';

  const res = await authFetch('/api/orders', { method: 'POST', body: JSON.stringify({ shipping_address: address }) });
  const data = await res.json();

  if (res.ok) {
    document.getElementById('checkout-form-section').classList.add('hidden');
    document.getElementById('success-section').classList.remove('hidden');
    document.getElementById('order-number').textContent = `#${String(data.orderId).padStart(4, '0')}`;
    updateCartCount();
  } else {
    errEl.textContent = data.error || 'Failed to place order';
    errEl.classList.add('show');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-lock"></i> Place Order';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadCheckoutSummary();
  document.getElementById('checkout-form')?.addEventListener('submit', placeOrder);
});
