"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCHEMA_SQL = void 0;
exports.SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  email     TEXT    NOT NULL UNIQUE,
  password  TEXT    NOT NULL,
  role      TEXT    NOT NULL DEFAULT 'owner',
  createdAt TEXT    NOT NULL DEFAULT (datetime('now')),
  updatedAt TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS restaurants (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  ownerId         INTEGER NOT NULL REFERENCES users(id),
  slug            TEXT    NOT NULL UNIQUE,
  name            TEXT    NOT NULL,
  phone           TEXT    NOT NULL DEFAULT '',
  whatsapp        TEXT    NOT NULL DEFAULT '',
  countryCode     TEXT    NOT NULL DEFAULT '+91',
  address         TEXT    NOT NULL DEFAULT '',
  facebook        TEXT    NOT NULL DEFAULT '',
  instagram       TEXT    NOT NULL DEFAULT '',
  swiggy          TEXT    NOT NULL DEFAULT '',
  zomato          TEXT    NOT NULL DEFAULT '',
  logo            TEXT    NOT NULL DEFAULT '',
  banner          TEXT    NOT NULL DEFAULT '',
  paymentMode     TEXT    NOT NULL DEFAULT 'whatsapp',
  axisApiKey      TEXT    NOT NULL DEFAULT '',
  axisApiSecret   TEXT    NOT NULL DEFAULT '',
  axisMerchantId  TEXT    NOT NULL DEFAULT '',
  currencyCode    TEXT    NOT NULL DEFAULT 'INR',
  currencySymbol  TEXT    NOT NULL DEFAULT '₹',
  enableDineIn    INTEGER NOT NULL DEFAULT 1,
  enablePickup    INTEGER NOT NULL DEFAULT 1,
  enableDelivery  INTEGER NOT NULL DEFAULT 0,
  minOrderPrice   REAL    NOT NULL DEFAULT 0,
  shippingCharges REAL    NOT NULL DEFAULT 0,
  isGrid          INTEGER NOT NULL DEFAULT 0,
  bgColor         TEXT    NOT NULL DEFAULT '#F5F1EB',
  textColor       TEXT    NOT NULL DEFAULT '#4A3A32',
  itemBgColor     TEXT    NOT NULL DEFAULT '#E8C4B8',
  itemTextColor   TEXT    NOT NULL DEFAULT '#4A3A32',
  itemButtonColor TEXT    NOT NULL DEFAULT '#C46A4B',
  catButtonColor  TEXT    NOT NULL DEFAULT '#7A8F58',
  catTextColor    TEXT    NOT NULL DEFAULT '#ffffff',
  isActive        INTEGER NOT NULL DEFAULT 1,
  createdAt       TEXT    NOT NULL DEFAULT (datetime('now')),
  updatedAt       TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurantId INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name         TEXT    NOT NULL,
  sortOrder    INTEGER NOT NULL DEFAULT 0,
  createdAt    TEXT    NOT NULL DEFAULT (datetime('now')),
  updatedAt    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS menu_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurantId INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name         TEXT    NOT NULL,
  description  TEXT    NOT NULL DEFAULT '',
  price        REAL    NOT NULL DEFAULT 0,
  salePrice    REAL    NOT NULL DEFAULT 0,
  images       TEXT    NOT NULL DEFAULT '[]',
  type         TEXT    NOT NULL DEFAULT 'simple',
  minOrder     INTEGER NOT NULL DEFAULT 1,
  isActive     INTEGER NOT NULL DEFAULT 1,
  sortOrder    INTEGER NOT NULL DEFAULT 0,
  createdAt    TEXT    NOT NULL DEFAULT (datetime('now')),
  updatedAt    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS menu_item_categories (
  menuItemId INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  categoryId INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (menuItemId, categoryId)
);

CREATE TABLE IF NOT EXISTS variants (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  menuItemId INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  label      TEXT    NOT NULL,
  price      REAL    NOT NULL,
  sortOrder  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS addons (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  menuItemId INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  price      REAL    NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  restaurantId     INTEGER NOT NULL REFERENCES restaurants(id),
  reference        TEXT    NOT NULL UNIQUE,
  items            TEXT    NOT NULL,
  amount           REAL    NOT NULL,
  status           TEXT    NOT NULL DEFAULT 'created',
  customerName     TEXT    NOT NULL DEFAULT '',
  customerPhone    TEXT    NOT NULL DEFAULT '',
  customerAddress  TEXT    NOT NULL DEFAULT '',
  orderType        TEXT    NOT NULL DEFAULT 'pickup',
  tableNumber      TEXT    NOT NULL DEFAULT '',
  gatewayPaymentId TEXT    NOT NULL DEFAULT '',
  createdAt        TEXT    NOT NULL DEFAULT (datetime('now')),
  updatedAt        TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_restaurants_owner   ON restaurants(ownerId);
CREATE INDEX IF NOT EXISTS idx_categories_rest     ON categories(restaurantId);
CREATE INDEX IF NOT EXISTS idx_menu_items_rest     ON menu_items(restaurantId);
CREATE INDEX IF NOT EXISTS idx_orders_rest         ON orders(restaurantId);
`;
