"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../db");
const router = (0, express_1.Router)();
// GET /r/:slug — public, no auth
router.get('/:slug', (req, res) => {
    const r = (0, db_1.queryOne)('SELECT * FROM restaurants WHERE slug = ? AND isActive = 1', [req.params.slug]);
    if (!r) {
        res.status(404).json({ error: 'Restaurant not found' });
        return;
    }
    const categories = (0, db_1.query)('SELECT * FROM categories WHERE restaurantId = ? ORDER BY sortOrder, id', [r.id]);
    const rawItems = (0, db_1.query)('SELECT * FROM menu_items WHERE restaurantId = ? AND isActive = 1 ORDER BY sortOrder, id', [r.id]);
    const menuItems = rawItems.map((item) => ({
        ...item,
        images: JSON.parse(item.images || '[]'),
        isActive: Boolean(item.isActive),
        isVeg: Boolean(item.isVeg),
        isBestseller: Boolean(item.isBestseller),
        categories: (0, db_1.query)('SELECT categoryId FROM menu_item_categories WHERE menuItemId = ?', [item.id]),
        variants: (0, db_1.query)('SELECT * FROM variants WHERE menuItemId = ? ORDER BY sortOrder, id', [item.id]),
        addons: (0, db_1.query)('SELECT * FROM addons WHERE menuItemId = ?', [item.id]),
    }));
    res.json({
        restaurant: {
            ...r,
            enableDineIn: Boolean(r.enableDineIn),
            enablePickup: Boolean(r.enablePickup),
            enableDelivery: Boolean(r.enableDelivery),
            isGrid: Boolean(r.isGrid),
        },
        categories,
        menuItems,
    });
});
exports.default = router;
