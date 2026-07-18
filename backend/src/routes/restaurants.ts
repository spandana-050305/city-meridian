import { Router } from 'express';
import { z } from 'zod';
import { queryOne, run } from '../db';
import { requireOwner } from '../middleware/auth';

const router = Router();

const UpdateSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  countryCode: z.string().optional(),
  address: z.string().optional(),
  facebook: z.string().optional(),
  instagram: z.string().optional(),
  swiggy: z.string().optional(),
  zomato: z.string().optional(),
  logo: z.string().optional(),
  banner: z.string().optional(),
  paymentMode: z.enum(['whatsapp', 'axis']).optional(),
  axisApiKey: z.string().optional(),
  axisApiSecret: z.string().optional(),
  axisMerchantId: z.string().optional(),
  currencyCode: z.string().optional(),
  currencySymbol: z.string().optional(),
  enableDineIn: z.union([z.boolean(), z.number().int()]).optional(),
  enablePickup: z.union([z.boolean(), z.number().int()]).optional(),
  enableDelivery: z.union([z.boolean(), z.number().int()]).optional(),
  minOrderPrice: z.number().min(0).optional(),
  shippingCharges: z.number().min(0).optional(),
  isGrid: z.union([z.boolean(), z.number().int()]).optional(),
  featuredSectionHeading: z.string().optional(),
  viewStyle: z.string().optional(),
  contactDetails: z.string().optional(),
  hideCurrencySymbol: z.union([z.boolean(), z.number().int()]).optional(),
  enableMobileBottomNav: z.union([z.boolean(), z.number().int()]).optional(),
  bgColor: z.string().optional(),
  textColor: z.string().optional(),
  itemBgColor: z.string().optional(),
  itemTextColor: z.string().optional(),
  itemButtonColor: z.string().optional(),
  catButtonColor: z.string().optional(),
  catTextColor: z.string().optional(),
  isActive: z.union([z.boolean(), z.number().int()]).optional(),
  upiId: z.string().optional(),
});

// GET /restaurants/mine
router.get('/mine', requireOwner, (req, res) => {
  const r = queryOne('SELECT * FROM restaurants WHERE ownerId = ? LIMIT 1', [req.user!.userId]);
  if (!r) { res.status(404).json({ error: 'No restaurant found' }); return; }
  res.json(r);
});

// PUT /restaurants/mine
router.put('/mine', requireOwner, (req, res) => {
  const p = UpdateSchema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }

  const restaurant = queryOne<{ id: number }>('SELECT id FROM restaurants WHERE ownerId = ?', [req.user!.userId]);
  if (!restaurant) { res.status(404).json({ error: 'No restaurant found' }); return; }

  const fields: string[] = [];
  const values: unknown[] = [];

  for (const [key, val] of Object.entries(p.data)) {
    if (val === undefined) continue;
    fields.push(`${key} = ?`);
    values.push(typeof val === 'boolean' ? (val ? 1 : 0) : val);
  }
  if (!fields.length) { res.status(400).json({ error: 'Nothing to update' }); return; }

  if (p.data.slug) {
    const exists = queryOne('SELECT id FROM restaurants WHERE slug = ? AND id != ?', [p.data.slug, restaurant.id]);
    if (exists) { res.status(409).json({ error: 'Slug already taken' }); return; }
  }

  fields.push("updatedAt = datetime('now')");
  values.push(restaurant.id);
  run(`UPDATE restaurants SET ${fields.join(', ')} WHERE id = ?`, values);
  res.json(queryOne('SELECT * FROM restaurants WHERE id = ?', [restaurant.id]));
});

export default router;
