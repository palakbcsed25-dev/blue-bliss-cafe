require('dotenv').config();
const path = require('node:path');
const express = require('express');
const { initializeDatabase } = require('./src/db/database');
const authRoutes = require('./src/routes/auth');
const menuRoutes = require('./src/routes/menu');
const orderRoutes = require('./src/routes/orders');
const contactRoutes = require('./src/routes/contact');
const adminRoutes = require('./src/routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

initializeDatabase();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// Health check for Render
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Blue Bliss Cafe API' });
});

// Clean page routes (extensionless support as well as .html)
const pages = ['index', 'about', 'menu', 'cart', 'orders', 'contact', 'blog', 'admin', 'login'];
for (const page of pages) {
  const routePath = page === 'index' ? '/' : `/${page}`;
  app.get(routePath, (_req, res) => {
    res.sendFile(path.join(__dirname, 'public', `${page}.html`));
  });
}

// Error handler (including multer errors)
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log(`Blue Bliss Cafe server running on http://localhost:${PORT}`);
});
