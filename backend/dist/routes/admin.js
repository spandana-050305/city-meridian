"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/owners', auth_1.requireAdmin, (_req, res) => {
    res.json((0, db_1.query)("SELECT id, email FROM users WHERE role = 'owner' ORDER BY email"));
});
router.post('/create-owner', auth_1.requireAdmin, async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        res.status(400).json({ error: 'Email and password required' });
        return;
    }
    if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters' });
        return;
    }
    if ((0, db_1.queryOne)('SELECT id FROM users WHERE email = ?', [email])) {
        res.status(409).json({ error: 'Email already registered' });
        return;
    }
    const hashed = await bcryptjs_1.default.hash(password, 10);
    const { lastInsertRowid } = (0, db_1.run)('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, hashed, 'owner']);
    res.status(201).json({ id: lastInsertRowid, email, role: 'owner' });
});
router.get('/restaurants', auth_1.requireAdmin, (_req, res) => {
    const sql = [
        "SELECT r.id, r.slug, r.name, r.paymentMode, r.isActive, r.createdAt,",
        "       u.email as ownerEmail,",
        "       (SELECT COUNT(*) FROM orders o WHERE o.restaurantId = r.id) as totalOrders,",
        "       (SELECT COUNT(*) FROM orders o WHERE o.restaurantId = r.id AND o.status = 'paid') as paidOrders",
        "FROM restaurants r JOIN users u ON u.id = r.ownerId",
        "ORDER BY r.createdAt DESC"
    ].join(' ');
    res.json((0, db_1.query)(sql));
});
router.get('/stats', auth_1.requireAdmin, (_req, res) => {
    const g = (sql, col) => ((0, db_1.queryOne)(sql) || {})[col] ?? 0;
    res.json({
        totalRestaurants: g('SELECT COUNT(*) as c FROM restaurants', 'c'),
        activeRestaurants: g("SELECT COUNT(*) as c FROM restaurants WHERE isActive=1", 'c'),
        totalOrders: g('SELECT COUNT(*) as c FROM orders', 'c'),
        paidOrders: g("SELECT COUNT(*) as c FROM orders WHERE status='paid'", 'c'),
        failedOrders: g("SELECT COUNT(*) as c FROM orders WHERE status='failed'", 'c'),
        pendingOrders: g("SELECT COUNT(*) as c FROM orders WHERE status='created'", 'c'),
        totalRevenue: g("SELECT COALESCE(SUM(amount),0) as s FROM orders WHERE status='paid'", 's'),
    });
});
router.get('/orders', auth_1.requireAdmin, (req, res) => {
    const { restaurantId, status, limit = '50', offset = '0' } = req.query;
    const conds = [];
    const params = [];
    if (restaurantId) {
        conds.push('o.restaurantId=?');
        params.push(restaurantId);
    }
    if (status) {
        conds.push('o.status=?');
        params.push(status);
    }
    const w = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    params.push(+limit, +offset);
    const sql = 'SELECT o.*, r.name as restaurantName FROM orders o JOIN restaurants r ON r.id=o.restaurantId ' + w + ' ORDER BY o.createdAt DESC LIMIT ? OFFSET ?';
    res.json((0, db_1.query)(sql, params));
});
exports.default = router;
