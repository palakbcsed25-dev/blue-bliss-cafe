// Tailwind CDN configuration
if (typeof tailwind !== 'undefined') {
  tailwind.config = {
    darkMode: 'class',
    theme: {
      extend: {
        colors: {
          cream: {
            50: '#FDFBF7',
            100: '#FAF7F2',
            200: '#F3EDE2',
            300: '#E6DCCB'
          },
          bliss: {
            50: '#EFF6FF',
            100: '#DBEAFE',
            200: '#BFDBFE',
            400: '#60A5FA',
            500: '#3B82F6',
            600: '#2563EB',
            700: '#1D4ED8',
            800: '#1E3A8A',
            900: '#0F294A',
            950: '#0B1324'
          }
        }
      }
    }
  };
}

// Apply saved theme immediately
(function initTheme() {
  const saved = localStorage.getItem('bb_theme');
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
})();

const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="#DBEAFE"/>
      <circle cx="300" cy="180" r="64" fill="#1D4ED8" opacity="0.15"/>
      <path d="M260 170h80v35c0 22-18 40-40 40s-40-18-40-40v-35zm80 8h14c10 0 18 8 18 18s-8 18-18 18h-14" fill="none" stroke="#1D4ED8" stroke-width="6" stroke-linecap="round"/>
      <text x="300" y="295" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#0F294A">Blue Bliss Cafe</text>
    </svg>`
  );

const BLUE_BLISS_LOGO_SVG = `
<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 shrink-0" aria-hidden="true">
  <rect width="48" height="48" rx="14" class="fill-bliss-700 dark:fill-bliss-600"/>
  <circle cx="24" cy="24" r="19" class="stroke-cream-100/30" stroke-width="1.5"/>
  <path d="M19 13C19 11 21 10 21 8M24 12C24 10 26 9 26 7M29 13C29 11 31 10 31 8" stroke="#FAF7F2" stroke-width="2" stroke-linecap="round"/>
  <path d="M14 19H32V27C32 31.9706 27.9706 36 23 36C18.0294 36 14 31.9706 14 27V19Z" fill="#FAF7F2"/>
  <path d="M32 21H35C36.6569 21 38 22.3431 38 24C38 25.6569 36.6569 27 35 27H32" stroke="#FAF7F2" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M12 38H34" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}

function getEffectivePrice(product) {
  const price = Number(product.price || 0);
  const disc = Number(product.discount_percent || 0);
  return Number((price * (1 - disc / 100)).toFixed(2));
}

function getToken() {
  return localStorage.getItem('bb_token') || '';
}

function getUser() {
  try {
    const raw = localStorage.getItem('bb_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setAuth(token, user) {
  localStorage.setItem('bb_token', token);
  localStorage.setItem('bb_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('bb_token');
  localStorage.removeItem('bb_user');
}

function getCart() {
  try {
    const raw = localStorage.getItem('bb_cart');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('bb_cart', JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(product, quantity = 1) {
  const cart = getCart();
  const existing = cart.find(item => item.product_id === product.id);
  const effectivePrice = getEffectivePrice(product);
  if (existing) {
    existing.quantity += quantity;
    existing.price = effectivePrice;
    existing.name = product.name;
    existing.image_url = product.image_url;
  } else {
    cart.push({
      product_id: product.id,
      name: product.name,
      price: effectivePrice,
      original_price: Number(product.price),
      discount_percent: Number(product.discount_percent || 0),
      image_url: product.image_url || FALLBACK_IMAGE,
      quantity
    });
  }
  saveCart(cart);
  showToast(`Added "${product.name}" to your cart`);
}

function updateCartBadge() {
  const cart = getCart();
  const totalQty = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  document.querySelectorAll('[data-cart-badge]').forEach(el => {
    el.textContent = totalQty;
    el.classList.toggle('hidden', totalQty === 0);
  });
}

async function apiFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function showToast(message, type = 'success') {
  let container = document.getElementById('bb-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'bb-toast-container';
    container.className = 'fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  const colorClass =
    type === 'error'
      ? 'bg-red-600 text-white'
      : 'bg-bliss-800 dark:bg-bliss-600 text-white';
  toast.className = `${colorClass} px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2.5 animate-fade-up`;
  toast.innerHTML = `<span>${type === 'error' ? '⚠️' : '✓'}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('bb_theme', isDark ? 'dark' : 'light');
  updateThemeIcons();
}

function updateThemeIcons() {
  const isDark = document.documentElement.classList.contains('dark');
  document.querySelectorAll('[data-theme-icon]').forEach(el => {
    el.innerHTML = isDark
      ? `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>`
      : `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>`;
  });
}

function renderLayout() {
  const user = getUser();
  const currentPath = window.location.pathname.replace(/\.html$/, '') || '/';

  const navLinks = [
    { href: '/index.html', match: ['/', '/index'], label: 'Home' },
    { href: '/about.html', match: ['/about'], label: 'About Us' },
    { href: '/menu.html', match: ['/menu'], label: 'Menu' },
    { href: '/blog.html', match: ['/blog'], label: 'Blog' },
    { href: '/contact.html', match: ['/contact'], label: 'Contact Us' },
    { href: '/orders.html', match: ['/orders'], label: 'My Orders' }
  ];

  const headerEl = document.getElementById('site-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <header class="sticky top-0 z-40 backdrop-blur-md bg-cream-50/90 dark:bg-bliss-950/90 border-b border-bliss-100 dark:border-bliss-800/60 transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-16 md:h-20">
            <a href="/index.html" class="flex items-center gap-3 group">
              ${BLUE_BLISS_LOGO_SVG}
              <div>
                <span class="font-serif-display text-xl font-bold tracking-tight text-bliss-900 dark:text-cream-50 block leading-none">Blue Bliss</span>
                <span class="text-[11px] uppercase tracking-[0.2em] text-bliss-600 dark:text-bliss-400 font-semibold">Artisan Cafe</span>
              </div>
            </a>

            <nav class="hidden lg:flex items-center gap-1">
              ${navLinks
                .map(link => {
                  const active = link.match.includes(currentPath);
                  return `<a href="${link.href}" class="px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-bliss-700 text-white dark:bg-bliss-500'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-bliss-50 dark:hover:bg-bliss-900/60 hover:text-bliss-700 dark:hover:text-bliss-300'
                  }">${link.label}</a>`;
                })
                .join('')}
              <a href="/admin.html" class="px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                currentPath === '/admin'
                  ? 'bg-bliss-700 text-white dark:bg-bliss-500'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-bliss-50 dark:hover:bg-bliss-900/60'
              }">Admin</a>
            </nav>

            <div class="flex items-center gap-2 sm:gap-3">
              <button onclick="toggleTheme()" type="button" title="Toggle Dark Mode" aria-label="Toggle Dark Mode"
                class="p-2.5 rounded-xl bg-cream-200/70 dark:bg-bliss-900 text-bliss-900 dark:text-cream-100 hover:bg-bliss-100 dark:hover:bg-bliss-800 transition">
                <span data-theme-icon></span>
              </button>

              <a href="/cart.html" aria-label="Shopping Cart"
                class="relative p-2.5 rounded-xl bg-bliss-50 dark:bg-bliss-900 text-bliss-700 dark:text-bliss-300 hover:bg-bliss-100 dark:hover:bg-bliss-800 transition">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
                </svg>
                <span data-cart-badge class="hidden absolute -top-1.5 -right-1.5 bg-bliss-700 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">0</span>
              </a>

              ${
                user
                  ? `<div class="hidden sm:flex items-center gap-2">
                      <span class="text-xs font-semibold px-3 py-1.5 rounded-full bg-cream-200 dark:bg-bliss-900 text-bliss-900 dark:text-cream-100">Hi, ${escapeHtml(user.name.split(' ')[0])}</span>
                      <button onclick="logoutUser()" class="px-3 py-2 rounded-xl text-xs font-semibold border border-bliss-200 dark:border-bliss-700 text-bliss-800 dark:text-cream-100 hover:bg-bliss-50 dark:hover:bg-bliss-900 transition">Logout</button>
                    </div>`
                  : `<a href="/login.html" class="hidden sm:inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold bg-bliss-700 hover:bg-bliss-800 text-white shadow-sm transition">Sign In</a>`
              }

              <button id="mobile-menu-btn" type="button" aria-label="Open menu"
                class="lg:hidden p-2.5 rounded-xl bg-cream-200/70 dark:bg-bliss-900 text-bliss-900 dark:text-cream-100">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
                </svg>
              </button>
            </div>
          </div>

          <!-- Mobile Nav -->
          <div id="mobile-menu" class="hidden lg:hidden pb-4 pt-2 border-t border-bliss-100 dark:border-bliss-800 space-y-1">
            ${navLinks
              .map(
                link => `<a href="${link.href}" class="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-bliss-50 dark:hover:bg-bliss-900">${link.label}</a>`
              )
              .join('')}
            <a href="/admin.html" class="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-bliss-50 dark:hover:bg-bliss-900">Admin Dashboard</a>
            <div class="pt-2 border-t border-bliss-100 dark:border-bliss-800">
              ${
                user
                  ? `<div class="flex items-center justify-between px-3 py-2">
                      <span class="text-sm font-semibold text-bliss-900 dark:text-cream-100">${escapeHtml(user.name)}</span>
                      <button onclick="logoutUser()" class="text-xs font-semibold text-red-600 dark:text-red-400">Logout</button>
                    </div>`
                  : `<a href="/login.html" class="block text-center px-4 py-2.5 rounded-xl text-sm font-semibold bg-bliss-700 text-white">Sign In / Register</a>`
              }
            </div>
          </div>
        </div>
      </header>
    `;

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileBtn && mobileMenu) {
      mobileBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
    }
  }

  const footerEl = document.getElementById('site-footer');
  if (footerEl) {
    footerEl.innerHTML = `
      <footer class="bg-bliss-900 dark:bg-bliss-950 text-cream-100 border-t border-bliss-800 mt-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div class="flex items-center gap-3 mb-4">
              ${BLUE_BLISS_LOGO_SVG}
              <div>
                <span class="font-serif-display text-xl font-bold block leading-none text-white">Blue Bliss Cafe</span>
                <span class="text-[11px] uppercase tracking-[0.2em] text-bliss-300">Brewed with Serenity</span>
              </div>
            </div>
            <p class="text-sm text-bliss-100/80 leading-relaxed">
              Handcrafted single-origin coffee, buttery French pastries, and wholesome sourdough plates delivered warm to your door with Cash on Delivery.
            </p>
          </div>

          <div>
            <h4 class="font-serif-display text-lg font-semibold text-white mb-4">Quick Links</h4>
            <ul class="space-y-2.5 text-sm text-bliss-100/80">
              <li><a href="/index.html" class="hover:text-white transition">Home</a></li>
              <li><a href="/menu.html" class="hover:text-white transition">Full Menu</a></li>
              <li><a href="/about.html" class="hover:text-white transition">About Us</a></li>
              <li><a href="/blog.html" class="hover:text-white transition">Cafe Journal</a></li>
              <li><a href="/contact.html" class="hover:text-white transition">Contact & Location</a></li>
            </ul>
          </div>

          <div>
            <h4 class="font-serif-display text-lg font-semibold text-white mb-4">Customer Care</h4>
            <ul class="space-y-2.5 text-sm text-bliss-100/80">
              <li><a href="/cart.html" class="hover:text-white transition">Shopping Cart</a></li>
              <li><a href="/orders.html" class="hover:text-white transition">My Orders</a></li>
              <li><a href="/login.html" class="hover:text-white transition">Sign In / Register</a></li>
              <li><a href="/admin.html" class="hover:text-white transition">Admin Dashboard</a></li>
            </ul>
          </div>

          <div>
            <h4 class="font-serif-display text-lg font-semibold text-white mb-4">Visit Our Cafe</h4>
            <p class="text-sm text-bliss-100/80 mb-2">42 Harbor Breeze Ave, Bluewater District</p>
            <p class="text-sm text-bliss-100/80 mb-2">Open Daily: 7:00 AM – 10:00 PM</p>
            <p class="text-sm text-bliss-200 font-medium">hello@blueblisscafe.com</p>
            <p class="text-sm text-bliss-200 font-medium mt-1">+1 (555) 234-8910</p>
          </div>
        </div>
        <div class="border-t border-bliss-800/80 py-5 text-center text-xs text-bliss-200/70">
          © ${new Date().getFullYear()} Blue Bliss Cafe. Crafted with care in Blue, White & Cream.
        </div>
      </footer>
    `;
  }

  updateThemeIcons();
  updateCartBadge();
}

function logoutUser() {
  clearAuth();
  showToast('Logged out successfully');
  setTimeout(() => {
    window.location.href = '/index.html';
  }, 500);
}

document.addEventListener('DOMContentLoaded', renderLayout);
