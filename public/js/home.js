let popularProductsCache = [];

async function loadHomeData() {
  try {
    const [offersRes, productsRes, reviewsRes] = await Promise.all([
      apiFetch('/api/offers'),
      apiFetch('/api/products?popular=true'),
      apiFetch('/api/reviews')
    ]);

    renderOffers(offersRes.offers || []);
    popularProductsCache = productsRes.products || [];
    renderPopularProducts(popularProductsCache);
    renderReviews(reviewsRes.reviews || []);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderOffers(offers) {
  const container = document.getElementById('home-offers');
  if (!offers.length) {
    container.innerHTML = `<div class="col-span-full text-center py-8 text-slate-500">No active offers right now. Check back soon!</div>`;
    return;
  }

  container.innerHTML = offers
    .slice(0, 3)
    .map(
      offer => `
      <div class="card-hover rounded-3xl p-6 bg-gradient-to-br from-white to-bliss-50 dark:from-bliss-900 dark:to-bliss-950 border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-bliss-700 text-white">${Number(offer.discount_percent)}% OFF</span>
            <span class="text-xs text-slate-500 dark:text-slate-400">Min ${formatMoney(offer.min_order_amount)}</span>
          </div>
          <h3 class="text-xl font-bold text-bliss-900 dark:text-white mb-2">${escapeHtml(offer.title)}</h3>
          <p class="text-sm text-slate-600 dark:text-slate-300 mb-5">${escapeHtml(offer.description)}</p>
        </div>
        <div class="flex items-center justify-between pt-4 border-t border-bliss-100 dark:border-bliss-800">
          <code class="px-3 py-1.5 rounded-lg bg-cream-200 dark:bg-bliss-800 text-bliss-900 dark:text-cream-50 font-bold text-xs tracking-wider">${escapeHtml(offer.code)}</code>
          <button onclick="copyOfferCode('${escapeHtml(offer.code)}')" class="text-xs font-semibold text-bliss-700 dark:text-bliss-400 hover:underline">Copy Code</button>
        </div>
      </div>`
    )
    .join('');
}

function copyOfferCode(code) {
  navigator.clipboard?.writeText(code).catch(() => {});
  showToast(`Promo code ${code} copied! Apply it in your cart.`);
}

function renderPopularProducts(products) {
  const container = document.getElementById('popular-products');
  if (!products.length) {
    container.innerHTML = `<div class="col-span-full text-center py-8 text-slate-500">No popular items found.</div>`;
    return;
  }

  container.innerHTML = products
    .slice(0, 8)
    .map(p => {
      const hasDiscount = Number(p.discount_percent) > 0;
      const finalPrice = getEffectivePrice(p);
      return `
      <article class="group card-hover bg-cream-50 dark:bg-bliss-900 rounded-3xl overflow-hidden border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col">
        <div class="relative h-48 overflow-hidden bg-bliss-100 dark:bg-bliss-800">
          <img src="${escapeHtml(p.image_url || FALLBACK_IMAGE)}" alt="${escapeHtml(p.name)} - ${escapeHtml(p.category_name)}"
            class="w-full h-full object-cover img-zoom" onerror="this.src=FALLBACK_IMAGE" />
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/90 dark:bg-bliss-950/90 text-bliss-800 dark:text-bliss-300 shadow-sm">
            ${escapeHtml(p.category_name)}
          </span>
          ${
            hasDiscount
              ? `<span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-bliss-700 text-white shadow">-${Number(p.discount_percent)}%</span>`
              : ''
          }
        </div>
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 class="text-lg font-bold text-bliss-900 dark:text-white leading-snug mb-1.5">${escapeHtml(p.name)}</h3>
            <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mb-4">${escapeHtml(p.description)}</p>
          </div>
          <div class="flex items-center justify-between pt-3 border-t border-bliss-100 dark:border-bliss-800">
            <div>
              <span class="text-lg font-bold text-bliss-800 dark:text-bliss-300">${formatMoney(finalPrice)}</span>
              ${hasDiscount ? `<span class="text-xs line-through text-slate-400 ml-1.5">${formatMoney(p.price)}</span>` : ''}
            </div>
            <button onclick="handleAddPopular(${p.id})"
              class="px-3.5 py-2 rounded-xl bg-bliss-700 hover:bg-bliss-800 text-white text-xs font-semibold transition">
              + Add
            </button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function handleAddPopular(id) {
  const product = popularProductsCache.find(p => p.id === id);
  if (product) addToCart(product, 1);
}

function renderReviews(reviews) {
  const container = document.getElementById('home-reviews');
  if (!reviews.length) {
    container.innerHTML = `<div class="col-span-full text-slate-500">Be the first to review Blue Bliss Cafe!</div>`;
    return;
  }

  container.innerHTML = reviews
    .slice(0, 4)
    .map(r => {
      const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      return `
      <div class="bg-white dark:bg-bliss-900 p-6 rounded-3xl border border-bliss-100 dark:border-bliss-800 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <span class="font-bold text-bliss-900 dark:text-white text-sm">${escapeHtml(r.customer_name)}</span>
          <span class="text-amber-500 text-sm tracking-wider">${stars}</span>
        </div>
        <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">"${escapeHtml(r.comment)}"</p>
      </div>`;
    })
    .join('');
}

document.addEventListener('DOMContentLoaded', () => {
  loadHomeData();

  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    reviewForm.addEventListener('submit', async e => {
      e.preventDefault();
      const customer_name = document.getElementById('rev-name').value.trim();
      const rating = Number(document.getElementById('rev-rating').value);
      const comment = document.getElementById('rev-comment').value.trim();

      try {
        await apiFetch('/api/reviews', {
          method: 'POST',
          body: JSON.stringify({ customer_name, rating, comment })
        });
        showToast('Thank you for your review!');
        reviewForm.reset();
        const { reviews } = await apiFetch('/api/reviews');
        renderReviews(reviews || []);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
});
