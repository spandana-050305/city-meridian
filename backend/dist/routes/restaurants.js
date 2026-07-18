"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const db_1 = require("../db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const UpdateSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).optional(),
    slug: zod_1.z.string().regex(/^[a-z0-9-]+$/).optional(),
    phone: zod_1.z.string().optional(),
    whatsapp: zod_1.z.string().optional(),
    countryCode: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    facebook: zod_1.z.string().optional(),
    instagram: zod_1.z.string().optional(),
    swiggy: zod_1.z.string().optional(),
    zomato: zod_1.z.string().optional(),
    logo: zod_1.z.string().optional(),
    banner: zod_1.z.string().optional(),
    paymentMode: zod_1.z.enum(['whatsapp', 'axis']).optional(),
    axisApiKey: zod_1.z.string().optional(),
    axisApiSecret: zod_1.z.string().optional(),
    axisMerchantId: zod_1.z.string().optional(),
    currencyCode: zod_1.z.string().optional(),
    currencySymbol: zod_1.z.string().optional(),
    enableDineIn: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    enablePickup: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    enableDelivery: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    minOrderPrice: zod_1.z.number().min(0).optional(),
    shippingCharges: zod_1.z.number().min(0).optional(),
    isGrid: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    featuredSectionHeading: zod_1.z.string().optional(),
    viewStyle: zod_1.z.string().optional(),
    contactDetails: zod_1.z.string().optional(),
    hideCurrencySymbol: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    enableMobileBottomNav: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    bgColor: zod_1.z.string().optional(),
    textColor: zod_1.z.string().optional(),
    itemBgColor: zod_1.z.string().optional(),
    itemTextColor: zod_1.z.string().optional(),
    itemButtonColor: zod_1.z.string().optional(),
    catButtonColor: zod_1.z.string().optional(),
    catTextColor: zod_1.z.string().optional(),
    isActive: zod_1.z.union([zod_1.z.boolean(), zod_1.z.number().int()]).optional(),
    upiId: zod_1.z.string().optional(),
});
// GET /restaurants/mine
router.get('/mine', auth_1.requireOwner, (req, res) => {
    const r = (0, db_1.queryOne)('SELECT * FROM restaurants WHERE ownerId = ? LIMIT 1', [req.user.userId]);
    if (!r) {
        res.status(404).json({ error: 'No restaurant found' });
        return;
    }
    res.json(r);
});
// PUT /restaurants/mine
router.put('/mine', auth_1.requireOwner, (req, res) => {
    const p = UpdateSchema.safeParse(req.body);
    if (!p.success) {
        res.status(400).json({ error: p.error.flatten() });
        return;
    }
    const restaurant = (0, db_1.queryOne)('SELECT id FROM restaurants WHERE ownerId = ?', [req.user.userId]);
    if (!restaurant) {
        res.status(404).json({ error: 'No restaurant found' });
        return;
    }
    const fields = [];
    const values = [];
    for (const [key, val] of Object.entries(p.data)) {
        if (val === undefined)
            continue;
        fields.push(`${key} = ?`);
        values.push(typeof val === 'boolean' ? (val ? 1 : 0) : val);
    }
    if (!fields.length) {
        res.status(400).json({ error: 'Nothing to update' });
        return;
    }
    if (p.data.slug) {
        const exists = (0, db_1.queryOne)('SELECT id FROM restaurants WHERE slug = ? AND id != ?', [p.data.slug, restaurant.id]);
        if (exists) {
            res.status(409).json({ error: 'Slug already taken' });
            return;
        }
    }
    fields.push("updatedAt = datetime('now')");
    values.push(restaurant.id);
    (0, db_1.run)(`UPDATE restaurants SET ${fields.join(', ')} WHERE id = ?`, values);
    res.json((0, db_1.queryOne)('SELECT * FROM restaurants WHERE id = ?', [restaurant.id]));
});
exports.default = router;
