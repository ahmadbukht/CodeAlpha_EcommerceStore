let currentCategory = 'All';
let currentSort = '';
let searchQuery = '';

async function loadCategories() {
  const res = await fetch('/api/products/categories');
  const cats = await res.json();
  const container = document.getElementById('categories');
  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'category-btn';
    btn.textContent = cat;
    btn.onclick = () => filterCategory(cat);
    container.appendChild(btn);
  });
}

async function loadProducts() {
  const grid = document.getElementById('products-grid');
  grid.innerHTML = '<div class="loading"><div class="spinner"></div><br>Loading products...</div>';

  const params = new URLSearchParams();
  if (currentCategory !== 'All') params.set('category', currentCategory);
  if (searchQuery) params.set('search', searchQuery);
  if (currentSort) params.set('sort', currentSort);

  const res = await fetch('/api/products?' + params);
  const products = await res.json();

  if (!products.length) {
    grid.innerHTML = '<div class="empty-state"><i class="fas fa-box-open"></i><h3>No products found</h3><p>Try a different search or category.</p></div>';
    return;
  }

  grid.innerHTML = products.map(p => `
    <div class="product-card">
      <a href="/product.html?id=${p.id}">
        <div class="product-card-img">
          <img src="${p.image_url}" alt="${p.name}" loading="lazy">
          <span class="product-badge">${p.category}</span>
        </div>
      </a>
      <div class="product-card-body">
        <h3 title="${p.name}">${p.name}</h3>
        <p>${p.description}</p>
      </div>
      <div class="product-card-footer">
        <span class="price">${formatPrice(p.price)}</span>
        <span class="stock-badge ${p.stock > 0 ? 'in-stock' : 'out-of-stock'}">${p.stock > 0 ? 'In Stock' : 'Sold Out'}</span>
      </div>
      <div style="padding: 0 16px 16px;">
        <button class="btn btn-primary btn-full btn-sm" onclick="quickAddToCart(${p.id}, '${p.name.replace(/'/g,"\\'")}', ${p.stock})">
          <i class="fas fa-cart-plus"></i> Add to Cart
        </button>
      </div>
    </div>
  `).join('');
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.category-btn').forEach(b => b.classList.toggle('active', b.textContent === cat || (cat === 'All' && b.textContent === 'All')));
  loadProducts();
}

function sortProducts() {
  currentSort = document.getElementById('sort-select').value;
  loadProducts();
}

function searchProducts() {
  searchQuery = document.getElementById('search-input').value.trim();
  loadProducts();
}

async function quickAddToCart(productId, name, stock) {
  if (!isLoggedIn()) { showToast('Please login to add items to cart', 'error'); window.location.href = '/login.html'; return; }
  if (stock < 1) { showToast('Product is out of stock', 'error'); return; }
  const res = await authFetch('/api/cart', { method: 'POST', body: JSON.stringify({ product_id: productId, quantity: 1 }) });
  const data = await res.json();
  if (res.ok) { showToast(`"${name}" added to cart!`, 'success'); updateCartCount(); }
  else showToast(data.error || 'Failed to add', 'error');
}

document.getElementById('search-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') searchProducts(); });

document.addEventListener('DOMContentLoaded', () => { loadCategories(); loadProducts(); });
