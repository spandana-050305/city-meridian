"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.migrate = migrate;
exports.query = query;
exports.queryOne = queryOne;
exports.run = run;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const schema_1 = require("./schema");
const { DatabaseSync } = require('node:sqlite');
const DB_PATH = process.env.DATABASE_PATH || path_1.default.join(__dirname, '../../data/restaurant.db');
const DB_DIR = path_1.default.dirname(DB_PATH);
if (!fs_1.default.existsSync(DB_DIR))
    fs_1.default.mkdirSync(DB_DIR, { recursive: true });
exports.db = new DatabaseSync(DB_PATH);
const COLUMN_MIGRATIONS = [
    "ALTER TABLE restaurants ADD COLUMN featuredSectionHeading TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE restaurants ADD COLUMN viewStyle TEXT NOT NULL DEFAULT 'modern'",
    "ALTER TABLE restaurants ADD COLUMN contactDetails TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE restaurants ADD COLUMN hideCurrencySymbol INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE restaurants ADD COLUMN enableMobileBottomNav INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE restaurants ADD COLUMN bgColor TEXT NOT NULL DEFAULT '#FBF7F2'",
    "ALTER TABLE restaurants ADD COLUMN textColor TEXT NOT NULL DEFAULT '#2D0A0A'",
    "ALTER TABLE restaurants ADD COLUMN itemBgColor TEXT NOT NULL DEFAULT '#F5D78A'",
    "ALTER TABLE restaurants ADD COLUMN itemTextColor TEXT NOT NULL DEFAULT '#2D0A0A'",
    "ALTER TABLE restaurants ADD COLUMN itemButtonColor TEXT NOT NULL DEFAULT '#C8972F'",
    "ALTER TABLE restaurants ADD COLUMN catButtonColor TEXT NOT NULL DEFAULT '#7A8F58'",
    "ALTER TABLE restaurants ADD COLUMN catTextColor TEXT NOT NULL DEFAULT '#ffffff'",
    "ALTER TABLE restaurants ADD COLUMN upiId TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE menu_items ADD COLUMN isVeg INTEGER NOT NULL DEFAULT 1",
    "ALTER TABLE menu_items ADD COLUMN isBestseller INTEGER NOT NULL DEFAULT 0",
];
function migrate() {
    const statements = schema_1.SCHEMA_SQL.split(';').map((s) => s.trim()).filter(Boolean);
    for (const sql of statements) {
        exports.db.exec(sql + ';');
    }
    for (const sql of COLUMN_MIGRATIONS) {
        try {
            exports.db.exec(sql + ';');
        }
        catch { /* column already exists */ }
    }
    // Apply Beige & Terracotta palette to restaurants still on old white defaults
    exports.db.exec(`UPDATE restaurants SET
    bgColor='#FBF7F2', textColor='#2D0A0A',
    itemBgColor='#F5D78A', itemTextColor='#2D0A0A',
    itemButtonColor='#C8972F', catButtonColor='#7A8F58', catTextColor='#ffffff'
    WHERE bgColor IN ('#ffffff','#f9fafb') OR bgColor IS NULL OR bgColor=''`);
    // Seed City Meridian — runs on every startup, skips if account already exists
    const existingUser = exports.db.prepare("SELECT id FROM users WHERE email = 'owner@citymeridian.com' LIMIT 1").get();
    if (!existingUser) {
        const hashed = bcryptjs_1.default.hashSync('meridian123', 10);
        const { lastInsertRowid: userId } = exports.db.prepare("INSERT INTO users (email, password, role) VALUES ('owner@citymeridian.com', ?, 'owner')").run(hashed);
        const existingRest = exports.db.prepare("SELECT id FROM restaurants WHERE slug = 'city-meridian' LIMIT 1").get();
        if (!existingRest) {
            exports.db.prepare("INSERT INTO restaurants (ownerId, slug, name) VALUES (?, 'city-meridian', 'City Meridian')").run(userId);
        }
        console.log('[db] Seeded: owner@citymeridian.com / meridian123');
    }
    else {
        // Ensure banner is set even on existing installs
        exports.db.exec("UPDATE restaurants SET banner='/banner.png' WHERE slug='city-meridian' AND (banner IS NULL OR banner='')");
    }
    console.log('[db] Ready ->', DB_PATH);
}
function query(sql, params = []) {
    return exports.db.prepare(sql).all(...params);
}
function queryOne(sql, params = []) {
    return exports.db.prepare(sql).get(...params) ?? null;
}
function run(sql, params = []) {
    return exports.db.prepare(sql).run(...params);
}
