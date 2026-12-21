document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-message').value.trim();

    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message })
      });
      showToast(res.message || 'Message sent successfully!');
      form.reset();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});
