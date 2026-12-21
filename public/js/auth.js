document.addEventListener('DOMContentLoaded', () => {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  const params = new URLSearchParams(window.location.search);
  const redirectTarget = params.get('redirect');

  function switchTab(mode) {
    if (mode === 'login') {
      loginForm.classList.remove('hidden');
      registerForm.classList.add('hidden');
      tabLogin.className = 'py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-bliss-800 text-bliss-900 dark:text-white shadow-sm transition';
      tabRegister.className = 'py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 transition';
    } else {
      registerForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
      tabRegister.className = 'py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-bliss-800 text-bliss-900 dark:text-white shadow-sm transition';
      tabLogin.className = 'py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 transition';
    }
  }

  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setAuth(res.token, res.user);
      showToast(`Welcome back, ${res.user.name}!`);
      setTimeout(() => {
        if (redirectTarget) {
          window.location.href = redirectTarget;
        } else if (res.user.role === 'admin') {
          window.location.href = '/admin.html';
        } else {
          window.location.href = '/menu.html';
        }
      }, 600);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const address = document.getElementById('reg-address').value.trim();
    const password = document.getElementById('reg-password').value;

    if (!/^\d{10}$/.test(phone)) {
      return showToast('Contact number must be exactly 10 digits.', 'error');
    }

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, address, password })
      });
      setAuth(res.token, res.user);
      showToast('Account created! Welcome to Blue Bliss Cafe.');
      setTimeout(() => {
        window.location.href = redirectTarget || '/menu.html';
      }, 600);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});
