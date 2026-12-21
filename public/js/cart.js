let appliedOffer = null;

function renderCart() {
  const cart = getCart();
  const listEl = document.getElementById('cart-items-list');
  const checkoutPanel = document.getElementById('checkout-panel');

  if (!cart.length) {
    listEl.innerHTML = `
      <div class="bg-white dark:bg-bliss-900 rounded-3xl p-12 text-center border border-bliss-100 dark:border-bliss-800">
        <div class="text-5xl mb-4">☕</div>
        <h2 class="text-2xl font-bold text-bliss-900 dark:text-white mb-2">Your Cart is Empty</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-6">Explore our artisan coffees, cold brews, and warm pastries to start your order.</p>
        <a href="/menu.html" class="inline-block px-6 py-3 rounded-2xl bg-bliss-700 hover:bg-bliss-800 text-white font-semibold text-sm transition">
          Browse Menu
        </a>
      </div>`;
    checkoutPanel.classList.add('opacity-60', 'pointer-events-none');
    updateSummary(0);
    return;
  }

  checkoutPanel.classList.remove('opacity-60', 'pointer-events-none');

  listEl.innerHTML = cart
    .map(
      item => `
      <div class="bg-white dark:bg-bliss-900 rounded-3xl p-4 sm:p-5 border border-bliss-100 dark:border-bliss-800 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        <img src="${escapeHtml(item.image_url || FALLBACK_IMAGE)}" alt="${escapeHtml(item.name)}"
          class="w-full sm:w-24 h-32 sm:h-24 object-cover rounded-2xl bg-bliss-50 shrink-0" onerror="this.src=FALLBACK_IMAGE" />
        <div class="flex-1 text-center sm:text-left">
          <h3 class="text-lg font-bold text-bliss-900 dark:text-white">${escapeHtml(item.name)}</h3>
          <p class="text-sm text-bliss-700 dark:text-bliss-300 font-semibold">${formatMoney(item.price)} each</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="changeQty(${item.product_id}, -1)" aria-label="Decrease quantity"
            class="w-9 h-9 rounded-xl bg-cream-200 dark:bg-bliss-800 font-bold hover:bg-bliss-100 transition">−</button>
          <span class="w-8 text-center font-bold text-sm">${item.quantity}</span>
          <button onclick="changeQty(${item.product_id}, 1)" aria-label="Increase quantity"
            class="w-9 h-9 rounded-xl bg-cream-200 dark:bg-bliss-800 font-bold hover:bg-bliss-100 transition">+</button>
        </div>
        <div class="text-right min-w-[80px]">
          <p class="font-bold text-bliss-900 dark:text-white">${formatMoney(item.price * item.quantity)}</p>
          <button onclick="removeCartItem(${item.product_id})" class="text-xs text-red-600 dark:text-red-400 hover:underline mt-1">Remove</button>
        </div>
      </div>`
    )
    .join('');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  updateSummary(subtotal);
}

function changeQty(productId, delta) {
  const cart = getCart();
  const item = cart.find(i => i.product_id === productId);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    saveCart(cart.filter(i => i.product_id !== productId));
  } else {
    saveCart(cart);
  }
  renderCart();
}

function removeCartItem(productId) {
  const cart = getCart().filter(i => i.product_id !== productId);
  saveCart(cart);
  showToast('Item removed from cart');
  renderCart();
}

function updateSummary(subtotal) {
  let discount = 0;
  if (appliedOffer) {
    if (subtotal >= appliedOffer.min_order_amount) {
      discount = Number(((subtotal * appliedOffer.discount_percent) / 100).toFixed(2));
    } else {
      appliedOffer = null;
      const statusEl = document.getElementById('promo-status');
      if (statusEl) statusEl.textContent = '';
    }
  }
  const total = Math.max(0, subtotal - discount);
  document.getElementById('summary-subtotal').textContent = formatMoney(subtotal);
  document.getElementById('summary-discount').textContent = `-${formatMoney(discount)}`;
  document.getElementById('summary-total').textContent = formatMoney(total);
}

function prefillCustomerDetails() {
  const user = getUser();
  const authWarning = document.getElementById('auth-warning');
  const deliveryFields = document.getElementById('delivery-fields');

  if (!user || !getToken()) {
    authWarning.classList.remove('hidden');
    deliveryFields.classList.add('hidden');
    return;
  }

  authWarning.classList.add('hidden');
  deliveryFields.classList.remove('hidden');
  document.getElementById('order-name').value = user.name || '';
  document.getElementById('order-phone').value = /^\d{10}$/.test(user.phone || '') ? user.phone : '';
  document.getElementById('order-address').value = user.address || '';
}

document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  prefillCustomerDetails();

  document.getElementById('apply-promo-btn').addEventListener('click', async () => {
    const code = document.getElementById('promo-code-input').value.trim().toUpperCase();
    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const statusEl = document.getElementById('promo-status');

    if (!code) {
      appliedOffer = null;
      statusEl.textContent = '';
      updateSummary(subtotal);
      return;
    }

    try {
      const res = await apiFetch('/api/offers/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal })
      });
      appliedOffer = res.offer;
      statusEl.className = 'text-xs mt-1.5 text-emerald-600 dark:text-emerald-400 font-semibold';
      statusEl.textContent = `Applied ${res.offer.code} (${res.offer.discount_percent}% off)!`;
      updateSummary(subtotal);
      showToast(`Promo code ${res.offer.code} applied!`);
    } catch (err) {
      appliedOffer = null;
      statusEl.className = 'text-xs mt-1.5 text-red-600 dark:text-red-400';
      statusEl.textContent = err.message;
      updateSummary(subtotal);
    }
  });

  document.getElementById('checkout-form').addEventListener('submit', async e => {
    e.preventDefault();
    const cart = getCart();
    if (!cart.length) return showToast('Your cart is empty', 'error');

    const customer_name = document.getElementById('order-name').value.trim();
    const customer_phone = document.getElementById('order-phone').value.trim();
    const delivery_address = document.getElementById('order-address').value.trim();
    const notes = document.getElementById('order-notes').value.trim();

    if (!/^\d{10}$/.test(customer_phone)) {
      return showToast('Contact number must be exactly 10 digits.', 'error');
    }

    const btn = document.getElementById('place-order-btn');
    btn.disabled = true;
    btn.textContent = 'Placing Order...';

    try {
      await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
          customer_name,
          customer_phone,
          delivery_address,
          notes,
          offer_code: appliedOffer ? appliedOffer.code : ''
        })
      });

      saveCart([]);
      showToast('Order placed successfully with Cash on Delivery!');
      setTimeout(() => {
        window.location.href = '/orders.html';
      }, 900);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Place Order (Cash on Delivery)';
    }
  });
});
