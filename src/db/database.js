const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'blue_bliss.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price REAL NOT NULL,
      discount_percent REAL DEFAULT 0,
      image_url TEXT DEFAULT '',
      is_popular INTEGER DEFAULT 0,
      is_available INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      code TEXT UNIQUE NOT NULL,
      discount_percent REAL NOT NULL,
      min_order_amount REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      valid_until TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      offer_code TEXT DEFAULT '',
      total_amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'Cash on Delivery',
      status TEXT DEFAULT 'Pending',
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  // 1. Seed default Admin account
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@gmail.com');
  if (!existingAdmin) {
    const adminHash = bcrypt.hashSync('Admin@123', 10);
    db.prepare(`
      INSERT INTO users (name, email, phone, address, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Blue Bliss Admin', 'admin@gmail.com', '9876543210', 'Blue Bliss Cafe HQ, 42 Harbor Breeze Ave', adminHash, 'admin');
  }

  // 2. Seed sample customer if no customers exist
  const customerCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'customer'").get().count;
  if (customerCount === 0) {
    const customerHash = bcrypt.hashSync('Customer@123', 10);
    db.prepare(`
      INSERT INTO users (name, email, phone, address, password_hash, role)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Sophia Bennett', 'sophia@example.com', '9123456789', '18 Creamery Lane, Apt 4B, Bluewater District', customerHash, 'customer');
  }

  // 3. Seed Categories
  const categoryCount = db.prepare('SELECT COUNT(*) AS count FROM categories').get().count;
  if (categoryCount === 0) {
    const insertCat = db.prepare('INSERT INTO categories (name, description, image_url) VALUES (?, ?, ?)');
    const categories = [
      ['Artisan Coffee', 'Handcrafted espresso, lattes, and velvety pour-overs roasted in small batches.', 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80'],
      ['Iced & Cold Brews', 'Refreshing 18-hour cold brews, iced lattes, and signature blue-bliss coolers.', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80'],
      ['Bakery & Pastries', 'Flaky butter croissants, blueberry muffins, and warm artisan pastries baked daily.', 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80'],
      ['Gourmet Sandwiches', 'Toasted sourdough paninis, avocado brioche, and savory cafe plates.', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80'],
      ['Specialty Teas', 'Organic matcha, chamomile infusions, and spiced chai lattes.', 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80']
    ];
    for (const cat of categories) {
      insertCat.run(...cat);
    }
  }

  // 4. Seed Products
  const productCount = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (productCount === 0) {
    const cats = db.prepare('SELECT id, name FROM categories').all();
    const catMap = Object.fromEntries(cats.map(c => [c.name, c.id]));
    const insertProd = db.prepare(`
      INSERT INTO products (category_id, name, description, price, discount_percent, image_url, is_popular, is_available)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const products = [
      [catMap['Artisan Coffee'], 'Blue Bliss Signature Latte', 'Double-shot single-origin espresso with velvety steamed oat milk and a hint of Madagascar vanilla.', 5.50, 10, 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Artisan Coffee'], 'Velvet Caramel Cappuccino', 'Rich espresso topped with aerated cream foam and house-made salted caramel drizzle.', 5.25, 0, 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Artisan Coffee'], 'Classic Honey Flat White', 'Silky micro-foam poured over ristretto shots with organic wildflower honey.', 4.95, 0, 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&w=800&q=80', 0],
      [catMap['Iced & Cold Brews'], 'Blueberry Cloud Cold Brew', '18-hour steeped cold brew crowned with our signature butterfly-pea blueberry sweet cream.', 6.25, 15, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Iced & Cold Brews'], 'Iced Vanilla Bean Espresso', 'Chilled espresso shaken with Madagascar vanilla syrup and poured over crystal ice.', 5.40, 0, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80', 0],
      [catMap['Iced & Cold Brews'], 'Creamy Iced Mocha', 'Artisan dark cocoa blended with cold-pressed espresso and chilled milk.', 5.80, 0, 'https://images.unsplash.com/photo-1592663527359-cf6642f54cff?auto=format&fit=crop&w=800&q=80', 0],
      [catMap['Bakery & Pastries'], 'Wild Blueberry Cream Muffin', 'Warm golden muffin bursting with wild blueberries and a crisp sugar-crumb topping.', 4.25, 0, 'https://images.unsplash.com/photo-1607958996333-41aef7caefaa?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Bakery & Pastries'], 'French Butter Croissant', '27-layer laminated pastry baked every morning until golden, flaky, and irresistibly buttery.', 3.95, 0, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Bakery & Pastries'], 'Cinnamon Swirl Brioche', 'Soft brioche rolled with Ceylon cinnamon and glazed with light vanilla cream.', 4.50, 10, 'https://images.unsplash.com/photo-1509365465985-25d11c17e812?auto=format&fit=crop&w=800&q=80', 0],
      [catMap['Gourmet Sandwiches'], 'Truffle Mushroom Sourdough Melt', 'Roasted cremini mushrooms, aged gruyere, and herb aioli pressed on artisan sourdough.', 9.50, 0, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80', 1],
      [catMap['Gourmet Sandwiches'], 'Avocado Pesto Brioche', 'Smashed avocado, basil pesto, heirloom tomato, and microgreens on toasted brioche.', 8.75, 0, 'https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=800&q=80', 0],
      [catMap['Specialty Teas'], 'Ceremonial Uji Matcha Latte', 'First-harvest Japanese green tea whisked to order with silky steamed milk.', 5.75, 0, 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80', 1]
    ];

    for (const p of products) {
      insertProd.run(...p);
    }
  }

  // 5. Seed Special Offers
  const offerCount = db.prepare('SELECT COUNT(*) AS count FROM offers').get().count;
  if (offerCount === 0) {
    const insertOffer = db.prepare(`
      INSERT INTO offers (title, description, code, discount_percent, min_order_amount, is_active, valid_until)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    insertOffer.run('Morning Bliss 15% Off', 'Enjoy 15% off on any order over $10. Perfect for your morning coffee & pastry.', 'BLISS15', 15, 10, '2027-12-31');
    insertOffer.run('Weekend Feast 20% Off', 'Save 20% on gourmet sandwiches and cold brews for orders above $25.', 'BLUE20', 20, 25, '2027-12-31');
    insertOffer.run('Welcome Treat 10% Off', 'Flat 10% discount on all cafe items with no minimum spend.', 'WELCOME10', 10, 0, '2027-12-31');
  }

  // 6. Seed Customer Reviews
  const reviewCount = db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count;
  if (reviewCount === 0) {
    const insertReview = db.prepare('INSERT INTO reviews (customer_name, rating, comment) VALUES (?, ?, ?)');
    insertReview.run('Elena Rostova', 5, 'The Blueberry Cloud Cold Brew is genuinely unforgettable! Warm atmosphere and super fast Cash on Delivery.');
    insertReview.run('Marcus Vance', 5, 'Best butter croissants in town. Ordering online is effortless and everything arrives warm and fresh.');
    insertReview.run('Priya Sharma', 5, 'Blue Bliss Signature Latte and the Truffle Mushroom Melt are my daily go-to. Love the calm blue aesthetic too.');
    insertReview.run('Daniel Kim', 4, 'Ceremonial Matcha Latte is smooth and never bitter. Great packaging and polite delivery.');
  }
}

module.exports = { db, initializeDatabase };
