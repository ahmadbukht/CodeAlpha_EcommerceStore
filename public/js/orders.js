async function loadOrders() {
  if (!isLoggedIn()) { window.location.href = '/login.html'; return; }

  const res = await authFetch('/api/orders');
  const orders = await res.json();
  const container = document.getElementById('orders-list');

  if (!orders.length) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-receipt"></i>
        <h3>No orders yet</h3>
        <p>Your order history will appear here after you make a purchase.</p>
        <a href="/" class="btn btn-primary">Start Shopping</a>
      </div>`;
    return;
  }

  container.innerHTML = orders.map(o => `
    <div class="order-card">
      <div class="order-card-header">
        <div>
          <div class="order-id">Order #${String(o.id).padStart(4,'0')}</div>
          <div class="order-date">${formatDate(o.created_at)}</div>
        </div>
        <span class="order-status status-${o.status}">${o.status}</span>
      </div>
      <div class="order-items-list">
        ${o.items.map(i => `
          <div class="order-item-row">
            <span>${i.product_name} × ${i.quantity}</span>
            <span>${formatPrice(i.price * i.quantity)}</span>
          </div>
        `).join('')}
      </div>
      <div class="order-card-footer">
        <span style="color:var(--text-muted);font-size:0.85rem"><i class="fas fa-map-marker-alt"></i> ${o.shipping_address}</span>
        <span class="order-total">${formatPrice(o.total_amount)}</span>
      </div>
    </div>
  `).join('');
}

document.addEventListener('DOMContentLoaded', loadOrders);
