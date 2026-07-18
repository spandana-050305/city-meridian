"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const rid = (req) => req.user?.restaurantId;
const VariantSchema = zod_1.z.object({ label: zod_1.z.string().min(1), price: zod_1.z.number().min(0), sortOrder: zod_1.z.number().int().optional() });
const AddonSchema = zod_1.z.object({ name: zod_1.z.string().min(1), price: zod_1.z.number().min(0) });
const ItemSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    description: zod_1.z.string().optional(),
    price: zod_1.z.number().min(0),
    salePrice: zod_1.z.number().min(0).optional(),
    images: zod_1.z.array(zod_1.z.string()).optional(),
    type: zod_1.z.enum(['simple', 'variant']).optional(),
    minOrder: zod_1.z.number().int().min(1).optional(),
    isActive: zod_1.z.boolean().optional(),
    isVeg: zod_1.z.boolean().optional(),
    isBestseller: zod_1.z.boolean().optional(),
    sortOrder: zod_1.z.number().int().optional(),
    categoryIds: zod_1.z.array(zod_1.z.number().int()).optional(),
    variants: zod_1.z.array(VariantSchema).optional(),
    addons: zod_1.z.array(AddonSchema).optional(),
});
function enrich(item) {
    return {
        ...item,
        images: JSON.parse(item.images || '[]'),
        isActive: Boolean(item.isActive),
        isVeg: Boolean(item.isVeg),
        isBestseller: Boolean(item.isBestseller),
        categories: (0, db_1.query)('SELECT mic.categoryId, c.name FROM menu_item_categories mic JOIN categories c ON c.id = mic.categoryId WHERE mic.menuItemId = ?', [item.id]),
        variants: (0, db_1.query)('SELECT * FROM variants WHERE menuItemId = ? ORDER BY sortOrder, id', [item.id]),
        addons: (0, db_1.query)('SELECT * FROM addons   WHERE menuItemId = ?', [item.id]),
    };
}
router.get('/', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    res.json((0, db_1.query)('SELECT * FROM menu_items WHERE restaurantId = ? ORDER BY sortOrder, id', [id]).map(enrich));
});
router.get('/:id', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const item = (0, db_1.queryOne)('SELECT * FROM menu_items WHERE id = ? AND restaurantId = ?', [req.params.id, id]);
    if (!item) {
        res.status(404).json({ error: 'Not found' });
        return;
    }
    res.json(enrich(item));
});
router.post('/', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const p = ItemSchema.safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const d = p.data;
    const { lastInsertRowid: itemId } = (0, db_1.run)('INSERT INTO menu_items (restaurantId,name,description,price,salePrice,images,type,minOrder,isActive,isVeg,isBestseller,sortOrder) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [id, d.name, d.description ?? '', d.price, d.salePrice ?? 0, JSON.stringify(d.images ?? []), d.type ?? 'simple', d.minOrder ?? 1, d.isActive !== false ? 1 : 0, d.isVeg !== false ? 1 : 0, d.isBestseller ? 1 : 0, d.sortOrder ?? 0]);
    d.categoryIds?.forEach(catId => (0, db_1.run)('INSERT OR IGNORE INTO menu_item_categories VALUES (?,?)', [itemId, catId]));
    d.variants?.forEach(v => (0, db_1.run)('INSERT INTO variants (menuItemId,label,price,sortOrder) VALUES (?,?,?,?)', [itemId, v.label, v.price, v.sortOrder ?? 0]));
    d.addons?.forEach(a => (0, db_1.run)('INSERT INTO addons (menuItemId,name,price) VALUES (?,?,?)', [itemId, a.name, a.price]));
    res.status(201).json(enrich((0, db_1.queryOne)('SELECT * FROM menu_items WHERE id = ?', [itemId])));
});
router.put('/:id', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    if (!(0, db_1.queryOne)('SELECT id FROM menu_items WHERE id = ? AND restaurantId = ?', [req.params.id, id])) {
        res.status(404).json({ error: 'Not found' });
        return;
    }
    const p = ItemSchema.partial().safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const d = p.data;
    const fields = [];
    const values = [];
    if (d.name !== undefined) {
        fields.push('name=?');
        values.push(d.name);
    }
    if (d.description !== undefined) {
        fields.push('description=?');
        values.push(d.description);
    }
    if (d.price !== undefined) {
        fields.push('price=?');
        values.push(d.price);
    }
    if (d.salePrice !== undefined) {
        fields.push('salePrice=?');
        values.push(d.salePrice);
    }
    if (d.images !== undefined) {
        fields.push('images=?');
        values.push(JSON.stringify(d.images));
    }
    if (d.type !== undefined) {
        fields.push('type=?');
        values.push(d.type);
    }
    if (d.minOrder !== undefined) {
        fields.push('minOrder=?');
        values.push(d.minOrder);
    }
    if (d.isActive !== undefined) {
        fields.push('isActive=?');
        values.push(d.isActive ? 1 : 0);
    }
    if (d.isVeg !== undefined) {
        fields.push('isVeg=?');
        values.push(d.isVeg ? 1 : 0);
    }
    if (d.isBestseller !== undefined) {
        fields.push('isBestseller=?');
        values.push(d.isBestseller ? 1 : 0);
    }
    if (d.sortOrder !== undefined) {
        fields.push('sortOrder=?');
        values.push(d.sortOrder);
    }
    if (fields.length) {
        fields.push("updatedAt=datetime('now')");
        values.push(req.params.id, id);
        (0, db_1.run)(`UPDATE menu_items SET ${fields.join(',')} WHERE id=? AND restaurantId=?`, values);
    }
    if (d.categoryIds !== undefined) {
        (0, db_1.run)('DELETE FROM menu_item_categories WHERE menuItemId=?', [req.params.id]);
        d.categoryIds.forEach(catId => (0, db_1.run)('INSERT OR IGNORE INTO menu_item_categories VALUES (?,?)', [req.params.id, catId]));
    }
    if (d.variants !== undefined) {
        (0, db_1.run)('DELETE FROM variants WHERE menuItemId=?', [req.params.id]);
        d.variants.forEach(v => (0, db_1.run)('INSERT INTO variants (menuItemId,label,price,sortOrder) VALUES (?,?,?,?)', [req.params.id, v.label, v.price, v.sortOrder ?? 0]));
    }
    if (d.addons !== undefined) {
        (0, db_1.run)('DELETE FROM addons WHERE menuItemId=?', [req.params.id]);
        d.addons.forEach(a => (0, db_1.run)('INSERT INTO addons (menuItemId,name,price) VALUES (?,?,?)', [req.params.id, a.name, a.price]));
    }
    res.json(enrich((0, db_1.queryOne)('SELECT * FROM menu_items WHERE id = ?', [req.params.id])));
});
router.delete('/:id', auth_1.requireOwner, (req, res) => {
    const id = rid(req);
    if (!id) {
        res.status(400).json({ error: 'No restaurant' });
        return;
    }
    const r = (0, db_1.run)('DELETE FROM menu_items WHERE id=? AND restaurantId=?', [req.params.id, id]);
    if (!r.changes) {
        res.status(404).json({ error: 'Not found' });
        return;
    }
    res.json({ ok: true });
});
exports.default = router;
