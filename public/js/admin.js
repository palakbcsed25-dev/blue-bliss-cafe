let adminCategories = [];
let adminProducts = [];
let adminOffers = [];
let adminOrders = [];

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];

function checkAdminAccess() {
  const user = getUser();
  const token = getToken();
  const gate = document.getElementById('admin-login-gate');
  const panel = document.getElementById('admin-panel');

  if (!token || !user || user.role !== 'admin') {
    gate.classList.remove('hidden');
    panel.classList.add('hidden');
    return false;
  }

  gate.classList.add('hidden');
  panel.classList.remove('hidden');
  document.getElementById('admin-user-badge').textContent = `${user.name} (${user.email})`;
  return true;
}

async function loadAllAdminData() {
  try {
    const [statsRes, catRes, prodRes, offerRes, orderRes, custRes, msgRes] = await Promise.all([
      apiFetch('/api/admin/stats'),
      apiFetch('/api/admin/categories'),
      apiFetch('/api/admin/products'),
      apiFetch('/api/admin/offers'),
      apiFetch('/api/admin/orders'),
      apiFetch('/api/admin/customers'),
      apiFetch('/api/admin/messages')
    ]);

    renderStats(statsRes.stats);
    adminCategories = catRes.categories || [];
    adminProducts = prodRes.products || [];
    adminOffers = offerRes.offers || [];
    adminOrders = orderRes.orders || [];

    renderCategoriesTab();
    renderProductsTab();
    renderOffersTab();
    renderOrdersTab();
    renderCustomersTab(custRes.customers || []);
    renderMessagesTab(msgRes.messages || []);
  } catch (err) {
    showToast(err.message, 'error');
    if (err.message.includes('Admin access') || err.message.includes('Session expired')) {
      clearAuth();
      checkAdminAccess();
    }
  }
}

function renderStats(s) {
  const cards = [
    { label: 'Total Revenue', value: formatMoney(s.totalRevenue), sub: `${s.totalOrders} total orders` },
    { label: 'Pending Orders', value: s.pendingOrders, sub: 'Awaiting confirmation' },
    { label: 'Menu Items', value: s.totalProducts, sub: `${s.totalCategories} categories` },
    { label: 'Customers', value: s.totalCustomers, sub: `${s.activeOffers} active offers` }
  ];
  document.getElementById('admin-stats').innerHTML = cards
    .map(
      c => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-5 border border-bliss-100 dark:border-bliss-800 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">${c.label}</p>
        <p class="text-2xl sm:text-3xl font-bold text-bliss-900 dark:text-white mt-1">${c.value}</p>
        <p class="text-xs text-bliss-600 dark:text-bliss-400 mt-1">${c.sub}</p>
      </div>`
    )
    .join('');
}

function renderOrdersTab() {
  const container = document.getElementById('tab-orders');
  if (!adminOrders.length) {
    container.innerHTML = `<div class="bg-white dark:bg-bliss-900 rounded-2xl p-8 text-center text-slate-500">No orders placed yet.</div>`;
    return;
  }

  container.innerHTML = adminOrders
    .map(
      o => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-5 border border-bliss-100 dark:border-bliss-800 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="font-bold text-bliss-900 dark:text-white">Order #${o.id}</span>
            <span class="text-xs text-slate-500 ml-2">${new Date(o.created_at + 'Z').toLocaleString()}</span>
            <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">
              <strong>${escapeHtml(o.customer_name)}</strong> • ${escapeHtml(o.customer_phone)} • ${escapeHtml(o.customer_email)}
            </p>
            <p class="text-xs text-slate-500 dark:text-slate-400">Address: ${escapeHtml(o.delivery_address)}</p>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-lg font-bold text-bliss-800 dark:text-bliss-300">${formatMoney(o.total_amount)}</span>
            <select onchange="updateOrderStatus(${o.id}, this.value)"
              class="px-3 py-2 rounded-xl bg-cream-50 dark:bg-bliss-950 border border-bliss-200 dark:border-bliss-700 text-xs font-semibold">
              ${ORDER_STATUSES.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="text-xs text-slate-600 dark:text-slate-300 bg-cream-50 dark:bg-bliss-950 rounded-xl p-3 space-y-1">
          ${(o.items || []).map(i => `<div class="flex justify-between"><span>${i.quantity} × ${escapeHtml(i.product_name)}</span><span>${formatMoney(i.line_total)}</span></div>`).join('')}
          ${o.notes ? `<p class="pt-1 text-bliss-700 dark:text-bliss-400">Note: ${escapeHtml(o.notes)}</p>` : ''}
        </div>
      </div>`
    )
    .join('');
}

async function updateOrderStatus(orderId, status) {
  try {
    await apiFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast(`Order #${orderId} updated to ${status}`);
    loadAllAdminData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderCategoriesTab() {
  const select = document.getElementById('prod-category');
  select.innerHTML = adminCategories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  const list = document.getElementById('admin-categories-list');
  list.innerHTML = adminCategories
    .map(
      c => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-5 border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-bliss-900 dark:text-white">${escapeHtml(c.name)}</h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-300">${c.product_count} items</span>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${escapeHtml(c.description)}</p>
        </div>
        <div class="flex gap-2 pt-2 border-t border-bliss-100 dark:border-bliss-800">
          <button onclick="editCategory(${c.id})" class="px-3 py-1.5 rounded-lg bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-200 text-xs font-semibold">Edit</button>
          <button onclick="deleteCategory(${c.id})" class="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 text-xs font-semibold">Delete</button>
        </div>
      </div>`
    )
    .join('');
}

function editCategory(id) {
  const cat = adminCategories.find(c => c.id === id);
  if (!cat) return;
  document.getElementById('cat-form-title').textContent = 'Edit Category';
  document.getElementById('cat-id').value = cat.id;
  document.getElementById('cat-name').value = cat.name;
  document.getElementById('cat-desc').value = cat.description || '';
  document.getElementById('cat-image').value = cat.image_url || '';
}

async function deleteCategory(id) {
  if (!confirm('Delete this category and all its food items?')) return;
  try {
    await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    showToast('Category deleted');
    loadAllAdminData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderProductsTab() {
  const list = document.getElementById('admin-products-list');
  if (!adminProducts.length) {
    list.innerHTML = `<div class="bg-white dark:bg-bliss-900 rounded-2xl p-8 text-center text-slate-500">No food items yet.</div>`;
    return;
  }
  list.innerHTML = adminProducts
    .map(
      p => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-4 border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <img src="${escapeHtml(p.image_url || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)}" class="w-20 h-20 rounded-xl object-cover shrink-0 bg-bliss-50" onerror="this.src=FALLBACK_IMAGE" />
        <div class="flex-1 text-center sm:text-left">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h3 class="font-bold text-bliss-900 dark:text-white">${escapeHtml(p.name)}</h3>
            <span class="text-[11px] px-2 py-0.5 rounded-full bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-300">${escapeHtml(p.category_name)}</span>
            ${p.is_popular ? `<span class="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Popular</span>` : ''}
            ${!p.is_available ? `<span class="text-[11px] px-2 py-0.5 rounded-full bg-red-100 text-red-700">Hidden</span>` : ''}
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${formatMoney(p.price)} ${p.discount_percent > 0 ? `• ${p.discount_percent}% off` : ''}</p>
        </div>
        <div class="flex gap-2">
          <button onclick="editProduct(${p.id})" class="px-3 py-1.5 rounded-lg bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-200 text-xs font-semibold">Edit</button>
          <button onclick="deleteProduct(${p.id})" class="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 text-xs font-semibold">Delete</button>
        </div>
      </div>`
    )
    .join('');
}

function editProduct(id) {
  const p = adminProducts.find(item => item.id === id);
  if (!p) return;
  document.getElementById('prod-form-title').textContent = 'Update Food Item';
  document.getElementById('prod-id').value = p.id;
  document.getElementById('prod-category').value = p.category_id;
  document.getElementById('prod-name').value = p.name;
  document.getElementById('prod-desc').value = p.description || '';
  document.getElementById('prod-price').value = p.price;
  document.getElementById('prod-discount').value = p.discount_percent || 0;
  document.getElementById('prod-image-url').value = p.image_url || '';
  document.getElementById('prod-popular').checked = Boolean(p.is_popular);
  document.getElementById('prod-available').checked = Boolean(p.is_available);
}

async function deleteProduct(id) {
  if (!confirm('Delete this food item?')) return;
  try {
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    showToast('Food item deleted');
    loadAllAdminData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderOffersTab() {
  const list = document.getElementById('admin-offers-list');
  list.innerHTML = adminOffers
    .map(
      o => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-5 border border-bliss-100 dark:border-bliss-800 shadow-sm space-y-2">
        <div class="flex items-center justify-between">
          <code class="px-2.5 py-1 rounded-lg bg-bliss-100 dark:bg-bliss-800 text-bliss-900 dark:text-white font-bold text-xs">${escapeHtml(o.code)}</code>
          <span class="text-xs font-bold ${o.is_active ? 'text-emerald-600' : 'text-slate-400'}">${o.is_active ? 'Active' : 'Inactive'}</span>
        </div>
        <h3 class="font-bold text-bliss-900 dark:text-white">${escapeHtml(o.title)} (${o.discount_percent}% off)</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400">Min order: ${formatMoney(o.min_order_amount)} • ${escapeHtml(o.description)}</p>
        <div class="flex gap-2 pt-2">
          <button onclick="editOffer(${o.id})" class="px-3 py-1.5 rounded-lg bg-bliss-50 dark:bg-bliss-800 text-bliss-700 dark:text-bliss-200 text-xs font-semibold">Edit</button>
          <button onclick="deleteOffer(${o.id})" class="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 text-xs font-semibold">Delete</button>
        </div>
      </div>`
    )
    .join('');
}

function editOffer(id) {
  const o = adminOffers.find(item => item.id === id);
  if (!o) return;
  document.getElementById('offer-form-title').textContent = 'Edit Offer';
  document.getElementById('offer-id').value = o.id;
  document.getElementById('offer-title').value = o.title;
  document.getElementById('offer-code').value = o.code;
  document.getElementById('offer-discount').value = o.discount_percent;
  document.getElementById('offer-min').value = o.min_order_amount;
  document.getElementById('offer-desc').value = o.description || '';
  document.getElementById('offer-active').checked = Boolean(o.is_active);
}

async function deleteOffer(id) {
  if (!confirm('Delete this offer?')) return;
  try {
    await apiFetch(`/api/admin/offers/${id}`, { method: 'DELETE' });
    showToast('Offer deleted');
    loadAllAdminData();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderCustomersTab(customers) {
  const container = document.getElementById('tab-customers');
  if (!customers.length) {
    container.innerHTML = `<div class="bg-white dark:bg-bliss-900 rounded-2xl p-8 text-center text-slate-500">No registered customers yet.</div>`;
    return;
  }
  container.innerHTML = `
    <div class="bg-white dark:bg-bliss-900 rounded-3xl border border-bliss-100 dark:border-bliss-800 overflow-x-auto shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-cream-50 dark:bg-bliss-950 text-xs uppercase text-slate-500">
          <tr>
            <th class="p-4">Name</th>
            <th class="p-4">Email</th>
            <th class="p-4">Phone</th>
            <th class="p-4">Address</th>
            <th class="p-4">Orders</th>
            <th class="p-4">Total Spent</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-bliss-100 dark:divide-bliss-800">
          ${customers
            .map(
              c => `
            <tr>
              <td class="p-4 font-semibold">${escapeHtml(c.name)}</td>
              <td class="p-4">${escapeHtml(c.email)}</td>
              <td class="p-4">${escapeHtml(c.phone)}</td>
              <td class="p-4 text-xs text-slate-500 max-w-xs">${escapeHtml(c.address)}</td>
              <td class="p-4 font-semibold">${c.order_count}</td>
              <td class="p-4 font-bold text-bliss-700 dark:text-bliss-300">${formatMoney(c.total_spent)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
}

function renderMessagesTab(messages) {
  const container = document.getElementById('tab-messages');
  if (!messages.length) {
    container.innerHTML = `<div class="bg-white dark:bg-bliss-900 rounded-2xl p-8 text-center text-slate-500">No contact messages yet.</div>`;
    return;
  }
  container.innerHTML = messages
    .map(
      m => `
      <div class="bg-white dark:bg-bliss-900 rounded-2xl p-5 border border-bliss-100 dark:border-bliss-800">
        <div class="flex justify-between text-xs text-slate-500 mb-1">
          <span><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)})</span>
          <span>${new Date(m.created_at + 'Z').toLocaleString()}</span>
        </div>
        <h4 class="font-bold text-bliss-900 dark:text-white text-sm">${escapeHtml(m.subject)}</h4>
        <p class="text-sm text-slate-600 dark:text-slate-300 mt-1">${escapeHtml(m.message)}</p>
      </div>`
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', () => {
  if (checkAdminAccess()) {
    loadAllAdminData();
  }

  // Admin login form
  document.getElementById('admin-login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res.user.role !== 'admin') {
        return showToast('This account does not have admin privileges.', 'error');
      }
      setAuth(res.token, res.user);
      showToast('Admin authenticated');
      checkAdminAccess();
      loadAllAdminData();
      renderLayout();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Tab switching
  document.querySelectorAll('.admin-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.admin-tab-btn').forEach(b => {
        b.className = 'admin-tab-btn px-4 py-2 rounded-xl text-sm font-semibold bg-white dark:bg-bliss-900 text-slate-700 dark:text-slate-200';
      });
      btn.className = 'admin-tab-btn px-4 py-2 rounded-xl text-sm font-semibold bg-bliss-700 text-white';
      document.querySelectorAll('.admin-tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`tab-${target}`).classList.remove('hidden');
    });
  });

  // Category Form
  document.getElementById('category-form').addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('cat-id').value;
    const payload = {
      name: document.getElementById('cat-name').value.trim(),
      description: document.getElementById('cat-desc').value.trim(),
      image_url: document.getElementById('cat-image').value.trim()
    };
    try {
      await apiFetch(id ? `/api/admin/categories/${id}` : '/api/admin/categories', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(id ? 'Category updated' : 'Category created');
      document.getElementById('cat-reset-btn').click();
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('cat-reset-btn').addEventListener('click', () => {
    document.getElementById('category-form').reset();
    document.getElementById('cat-id').value = '';
    document.getElementById('cat-form-title').textContent = 'Add Category';
  });

  // Product Form (with optional file upload)
  document.getElementById('product-form').addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    let imageUrl = document.getElementById('prod-image-url').value.trim();
    const fileInput = document.getElementById('prod-image-file');

    try {
      if (fileInput.files && fileInput.files[0]) {
        const fd = new FormData();
        fd.append('image', fileInput.files[0]);
        const uploadRes = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
        imageUrl = uploadRes.imageUrl;
      }

      const payload = {
        category_id: Number(document.getElementById('prod-category').value),
        name: document.getElementById('prod-name').value.trim(),
        description: document.getElementById('prod-desc').value.trim(),
        price: Number(document.getElementById('prod-price').value),
        discount_percent: Number(document.getElementById('prod-discount').value || 0),
        image_url: imageUrl,
        is_popular: document.getElementById('prod-popular').checked,
        is_available: document.getElementById('prod-available').checked
      };

      await apiFetch(id ? `/api/admin/products/${id}` : '/api/admin/products', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(id ? 'Food item updated' : 'Food item added');
      document.getElementById('prod-reset-btn').click();
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('prod-reset-btn').addEventListener('click', () => {
    document.getElementById('product-form').reset();
    document.getElementById('prod-id').value = '';
    document.getElementById('prod-available').checked = true;
    document.getElementById('prod-form-title').textContent = 'Add Food Item';
  });

  // Offer Form
  document.getElementById('offer-form').addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('offer-id').value;
    const payload = {
      title: document.getElementById('offer-title').value.trim(),
      code: document.getElementById('offer-code').value.trim().toUpperCase(),
      discount_percent: Number(document.getElementById('offer-discount').value),
      min_order_amount: Number(document.getElementById('offer-min').value || 0),
      description: document.getElementById('offer-desc').value.trim(),
      is_active: document.getElementById('offer-active').checked
    };
    try {
      await apiFetch(id ? `/api/admin/offers/${id}` : '/api/admin/offers', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      showToast(id ? 'Offer updated' : 'Offer added');
      document.getElementById('offer-reset-btn').click();
      loadAllAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('offer-reset-btn').addEventListener('click', () => {
    document.getElementById('offer-form').reset();
    document.getElementById('offer-id').value = '';
    document.getElementById('offer-active').checked = true;
    document.getElementById('offer-form-title').textContent = 'Add Special Offer';
  });
});
