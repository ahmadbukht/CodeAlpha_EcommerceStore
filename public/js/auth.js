const API = '';

function getToken() { return localStorage.getItem('token'); }
function getUser() { return JSON.parse(localStorage.getItem('user') || 'null'); }
function isLoggedIn() { return !!getToken(); }

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
}

function authFetch(url, options = {}) {
  const token = getToken();
  return fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
}

function updateNavbar() {
  const user = getUser();
  const loggedIn = isLoggedIn();

  const authBtn = document.getElementById('auth-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const ordersLink = document.getElementById('orders-link');
  const userDisplay = document.getElementById('user-display');

  if (authBtn) { authBtn.classList.toggle('hidden', loggedIn); }
  if (logoutBtn) { logoutBtn.classList.toggle('hidden', !loggedIn); }
  if (ordersLink) { ordersLink.classList.toggle('hidden', !loggedIn); }
  if (userDisplay && user) { userDisplay.textContent = `Hi, ${user.username}`; userDisplay.classList.toggle('hidden', !loggedIn); }
}

function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3500);
}

async function updateCartCount() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  if (!isLoggedIn()) { badge.textContent = '0'; return; }
  try {
    const r = await authFetch('/api/cart');
    const items = await r.json();
    const total = Array.isArray(items) ? items.reduce((s, i) => s + i.quantity, 0) : 0;
    badge.textContent = total;
  } catch { badge.textContent = '0'; }
}

function formatPrice(p) { return `$${Number(p).toFixed(2)}`; }
function formatDate(d) { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }

document.addEventListener('DOMContentLoaded', () => { updateNavbar(); updateCartCount(); });
