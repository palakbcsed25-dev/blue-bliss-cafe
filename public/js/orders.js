const STATUS_COLORS = {
  Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  Confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  Preparing: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  'Out for Delivery': 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  Delivered: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  Cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
};

async function loadMyOrders() {
  const container = document.getElementById('orders-container');

  if (!getToken()) {
    container.innerHTML = `
      <div class="bg-white dark:bg-bliss-900 rounded-3xl p-10 text-center border border-bliss-100 dark:border-bliss-800">
        <h2 class="text-2xl font-bold text-bliss-900 dark:text-white mb-2">Sign in to view your orders</h2>
        <p class="text-sm text-slate-500 dark:text-slate-400 mb-6">Log in with your Blue Bliss Cafe account to track past and active orders.</p>
        <a href="/login.html?redirect=/orders.html" class="inline-block px-6 py-3 rounded-2xl bg-bliss-700 text-white font-semibold text-sm">Sign In</a>
      </div>`;
    return;
  }

  try {
    const { orders } = await apiFetch('/api/orders/my');
    if (!orders.length) {
      container.innerHTML = `
        <div class="bg-white dark:bg-bliss-900 rounded-3xl p-10 text-center border border-bliss-100 dark:border-bliss-800">
          <p class="text-lg font-bold text-bliss-900 dark:text-white mb-2">No orders placed yet</p>
          <p class="text-sm text-slate-500 mb-6">Treat yourself to a fresh coffee or pastry from our menu!</p>
          <a href="/menu.html" class="inline-block px-6 py-3 rounded-2xl bg-bliss-700 text-white font-semibold text-sm">Browse Menu</a>
        </div>`;
      return;
    }

    container.innerHTML = orders
      .map(order => {
        const badgeClass = STATUS_COLORS[order.status] || STATUS_COLORS.Pending;
        return `
        <article class="bg-white dark:bg-bliss-900 rounded-3xl p-6 border border-bliss-100 dark:border-bliss-800 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-bliss-100 dark:border-bliss-800">
            <div>
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Order #${order.id} • ${new Date(order.created_at + 'Z').toLocaleString()}</span>
              <h2 class="text-lg font-bold text-bliss-900 dark:text-white mt-0.5">${escapeHtml(order.payment_method)}</h2>
            </div>
            <span class="px-3.5 py-1.5 rounded-full text-xs font-bold ${badgeClass}">${escapeHtml(order.status)}</span>
          </div>

          <div class="space-y-2">
            ${(order.items || [])
              .map(
                item => `
              <div class="flex justify-between text-sm">
                <span class="text-slate-700 dark:text-slate-200">${item.quantity} × ${escapeHtml(item.product_name)}</span>
                <span class="font-semibold">${formatMoney(item.line_total)}</span>
              </div>`
              )
              .join('')}
          </div>

          <div class="pt-4 border-t border-bliss-100 dark:border-bliss-800 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div class="text-xs text-slate-500 dark:text-slate-400">
              <span>Deliver to: <strong class="text-slate-700 dark:text-slate-200">${escapeHtml(order.delivery_address)}</strong></span>
              ${order.offer_code ? `<span class="ml-3 text-emerald-600 dark:text-emerald-400 font-semibold">Promo: ${escapeHtml(order.offer_code)}</span>` : ''}
            </div>
            <div class="text-right">
              ${order.discount_amount > 0 ? `<span class="text-xs text-emerald-600 mr-2">Saved ${formatMoney(order.discount_amount)}</span>` : ''}
              <span class="text-lg font-bold text-bliss-800 dark:text-bliss-300">Total: ${formatMoney(order.total_amount)}</span>
            </div>
          </div>
        </article>`;
      })
      .join('');
  } catch (err) {
    container.innerHTML = `<div class="p-6 rounded-2xl bg-red-50 text-red-700">${escapeHtml(err.message)}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', loadMyOrders);
