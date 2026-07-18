"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const Schema = zod_1.z.object({ name: zod_1.z.string().min(1), sortOrder: zod_1.z.number().int().optional() });
const rid = (req) => req.user?.restaurantId;
router.get('/', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    res.json((0, db_1.query)('SELECT * FROM categories WHERE restaurantId = ? ORDER BY sortOrder, id', [id]));
});
router.post('/', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const p = Schema.safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const { lastInsertRowid } = (0, db_1.run)('INSERT INTO categories (restaurantId, name, sortOrder) VALUES (?, ?, ?)', [id, p.data.name, p.data.sortOrder ?? 0]);
    res.status(201).json((0, db_1.queryOne)('SELECT * FROM categories WHERE id = ?', [lastInsertRowid]));
});
router.put('/:id', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const p = Schema.partial().safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const fields = Object.entries(p.data).filter(([, v]) => v !== undefined).map(([k]) => `${k} = ?`);
    const values = Object.values(p.data).filter(v => v !== undefined);
    if (!fields.length) {
        res.status(400).json({ error: 'Nothing to update' });
        return;
    }
    fields.push("updatedAt = datetime('now')");
    values.push(req.params.id, id);
    (0, db_1.run)(`UPDATE categories SET ${fields.join(', ')} WHERE id = ? AND restaurantId = ?`, values);
    res.json((0, db_1.queryOne)('SELECT * FROM categories WHERE id = ?', [req.params.id]));
});
router.delete('/:id', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const r = (0, db_1.run)('DELETE FROM categories WHERE id = ? AND restaurantId = ?', [req.params.id, id]);
    if (!r.changes) {
        res.status(404).json({ error: 'Not found' });
        return;
    }
    res.json({ ok: true });
});
exports.default = router;
