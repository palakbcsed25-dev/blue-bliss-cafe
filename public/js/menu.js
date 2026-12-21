let allProducts = [];
let selectedCategoryId = 'all';

async function initMenu() {
  try {
    const [catRes, prodRes] = await Promise.all([
      apiFetch('/api/categories'),
      apiFetch('/api/products')
    ]);
    renderCategories(catRes.categories || []);
    allProducts = prodRes.products || [];
    renderMenuGrid();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderCategories(categories) {
  const container = document.getElementById('category-filters');
  const buttons = [
    { id: 'all', name: 'All Items' },
    ...categories.map(c => ({ id: String(c.id), name: c.name }))
  ];

  container.innerHTML = buttons
    .map(btn => {
      const active = selectedCategoryId === btn.id;
      return `
      <button onclick="selectCategory('${btn.id}')"
        class="px-4 py-2 rounded-xl text-sm font-semibold transition ${
          active
            ? 'bg-bliss-700 text-white shadow-sm'
            : 'bg-white dark:bg-bliss-900 text-slate-700 dark:text-slate-200 border border-bliss-100 dark:border-bliss-800 hover:bg-bliss-50 dark:hover:bg-bliss-800'
        }">
        ${escapeHtml(btn.name)}
      </button>`;
    })
    .join('');
}

async function selectCategory(catId) {
  selectedCategoryId = catId;
  const { categories } = await apiFetch('/api/categories');
  renderCategories(categories || []);
  renderMenuGrid();
}

function renderMenuGrid() {
  const query = (document.getElementById('menu-search')?.value || '').trim().toLowerCase();
  const filtered = allProducts.filter(p => {
    const matchesCat = selectedCategoryId === 'all' || String(p.category_id) === selectedCategoryId;
    const matchesSearch =
      !query ||
      p.name.toLowerCase().includes(query) ||
      (p.description || '').toLowerCase().includes(query) ||
      (p.category_name || '').toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });

  const grid = document.getElementById('menu-grid');
  if (!filtered.length) {
    grid.innerHTML = `
      <div class="col-span-full text-center py-14 bg-white dark:bg-bliss-900 rounded-3xl border border-bliss-100 dark:border-bliss-800">
        <p class="text-lg font-semibold text-bliss-900 dark:text-white">No matching menu items found</p>
        <p class="text-sm text-slate-500 mt-1">Try clearing your search or selecting another category.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered
    .map(p => {
      const hasDiscount = Number(p.discount_percent) > 0;
      const finalPrice = getEffectivePrice(p);
      return `
      <article class="group card-hover bg-white dark:bg-bliss-900 rounded-3xl overflow-hidden border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col">
        <div class="relative h-52 overflow-hidden bg-bliss-100 dark:bg-bliss-800">
          <img src="${escapeHtml(p.image_url || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)} - ${escapeHtml(p.category_name)}"
            class="w-full h-full object-cover img-zoom" onerror="this.src=FALLBACK_IMAGE" />
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 dark:bg-bliss-950/90 text-bliss-800 dark:text-bliss-300 shadow-sm">
            ${escapeHtml(p.category_name)}
          </span>
          ${
            hasDiscount
              ? `<span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-bliss-700 text-white shadow">-${Number(p.discount_percent)}%</span>`
              : p.is_popular
                ? `<span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow">Popular</span>`
                : ''
          }
        </div>
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h2 class="text-lg font-bold text-bliss-900 dark:text-white leading-snug mb-1.5">${escapeHtml(p.name)}</h2>
            <p class="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">${escapeHtml(p.description)}</p>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-bliss-100 dark:border-bliss-800">
            <div>
              <span class="text-lg font-bold text-bliss-800 dark:text-bliss-300">${formatMoney(finalPrice)}</span>
              ${hasDiscount ? `<span class="text-xs line-through text-slate-400 ml-1.5">${formatMoney(p.price)}</span>` : ''}
            </div>
            <button onclick="handleAddMenu(${p.id})"
              class="px-4 py-2 rounded-xl bg-bliss-700 hover:bg-bliss-800 text-white text-xs font-semibold transition">
              Add to Cart
            </button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function handleAddMenu(id) {
  const product = allProducts.find(p => p.id === id);
  if (product) addToCart(product, 1);
}

document.addEventListener('DOMContentLoaded', () => {
  initMenu();
  const searchInput = document.getElementById('menu-search');
  if (searchInput) {
    searchInput.addEventListener('input', renderMenuGrid);
  }
});
