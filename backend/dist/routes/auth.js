"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const db_1 = require("../db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const RegisterSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    restaurantName: zod_1.z.string().min(1, 'Restaurant name is required'),
    restaurantSlug: zod_1.z.string()
        .min(2)
        .regex(/^[a-z0-9-]+$/, 'Slug: only lowercase letters, numbers, hyphens'),
});
const LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string(),
});
// POST /auth/register — creates owner user + restaurant in one step
router.post('/register', async (req, res) => {
    const p = RegisterSchema.safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const { email, password, restaurantName, restaurantSlug } = p.data;
    if ((0, db_1.queryOne)('SELECT id FROM users WHERE email = ?', [email])) {
        res.status(409).json({ error: 'Email already registered' });
        return;
    }
    if ((0, db_1.queryOne)('SELECT id FROM restaurants WHERE slug = ?', [restaurantSlug])) {
        res.status(409).json({ error: 'That URL is already taken — try another slug' });
        return;
    }
    const hashed = await bcryptjs_1.default.hash(password, 10);
    const { lastInsertRowid: userId } = (0, db_1.run)('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, hashed, 'owner']);
    const { lastInsertRowid: restaurantId } = (0, db_1.run)('INSERT INTO restaurants (ownerId, slug, name) VALUES (?, ?, ?)', [userId, restaurantSlug, restaurantName]);
    const token = (0, auth_1.signToken)({ userId, role: 'owner', restaurantId });
    res.status(201).json({ token, userId, role: 'owner', email, restaurantId });
});
// POST /auth/login
router.post('/login', async (req, res) => {
    const p = LoginSchema.safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const user = (0, db_1.queryOne)('SELECT id, email, password, role FROM users WHERE email = ?', [p.data.email]);
    if (!user || !await bcryptjs_1.default.compare(p.data.password, user.password)) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
    }
    let restaurantId;
    if (user.role === 'owner') {
        const r = (0, db_1.queryOne)('SELECT id FROM restaurants WHERE ownerId = ? LIMIT 1', [user.id]);
        restaurantId = r?.id;
    }
    res.json({
        token: (0, auth_1.signToken)({ userId: user.id, role: user.role, restaurantId }),
        userId: user.id, role: user.role, email: user.email, restaurantId,
    });
});
// GET /auth/me
router.get('/me', auth_1.requireAuth, (req, res) => {
    const user = (0, db_1.queryOne)('SELECT id, email, role FROM users WHERE id = ?', [req.user.userId]);
    res.json({ ...user, restaurantId: req.user.restaurantId });
});
exports.default = router;
