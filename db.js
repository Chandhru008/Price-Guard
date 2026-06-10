/* ============================================
   PriceGuard — Database Layer (SQLite)
   ============================================ */

const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = path.join(__dirname, "priceguard.db");
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma("journal_mode = WAL");

// =====================================
// Schema — Create Tables
// =====================================

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tracked_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_data TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS price_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    target_price INTEGER NOT NULL,
    product_data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    query TEXT NOT NULL,
    results_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// =====================================
// User Operations
// =====================================

const createUser = db.prepare(`
  INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
`);

const findUserByEmail = db.prepare(`
  SELECT * FROM users WHERE email = ?
`);

const findUserById = db.prepare(`
  SELECT id, name, email, created_at FROM users WHERE id = ?
`);

// =====================================
// Tracked Products Operations
// =====================================

const getTrackedProducts = db.prepare(`
  SELECT * FROM tracked_products WHERE user_id = ? ORDER BY created_at DESC
`);

const addTrackedProduct = db.prepare(`
  INSERT INTO tracked_products (user_id, product_data) VALUES (?, ?)
`);

const removeTrackedProduct = db.prepare(`
  DELETE FROM tracked_products WHERE id = ? AND user_id = ?
`);

const getTrackedProductCount = db.prepare(`
  SELECT COUNT(*) as count FROM tracked_products WHERE user_id = ?
`);

// =====================================
// Price Alerts Operations
// =====================================

const getPriceAlerts = db.prepare(`
  SELECT * FROM price_alerts WHERE user_id = ? ORDER BY created_at DESC
`);

const addPriceAlert = db.prepare(`
  INSERT INTO price_alerts (user_id, product_name, target_price, product_data) VALUES (?, ?, ?, ?)
`);

const removePriceAlert = db.prepare(`
  DELETE FROM price_alerts WHERE id = ? AND user_id = ?
`);

// =====================================
// Search History Operations
// =====================================

const addSearchHistory = db.prepare(`
  INSERT INTO search_history (user_id, query, results_count) VALUES (?, ?, ?)
`);

const getSearchHistory = db.prepare(`
  SELECT * FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20
`);

// =====================================
// Export
// =====================================

module.exports = {
  db,
  createUser,
  findUserByEmail,
  findUserById,
  getTrackedProducts,
  addTrackedProduct,
  removeTrackedProduct,
  getTrackedProductCount,
  getPriceAlerts,
  addPriceAlert,
  removePriceAlert,
  addSearchHistory,
  getSearchHistory,
};
