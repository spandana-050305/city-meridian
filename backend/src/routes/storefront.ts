import { Router } from 'express';
import { query, queryOne } from '../db';

const router = Router();

// GET /r/:slug — public, no auth
router.get('/:slug', (req, res) => {
  const r = queryOne<any>('SELECT * FROM restaurants WHERE slug = ? AND isActive = 1', [req.params.slug]);
  if (!r) { res.status(404).json({ error: 'Restaurant not found' }); return; }

  const categories = query('SELECT * FROM categories WHERE restaurantId = ? ORDER BY sortOrder, id', [r.id]);
  const rawItems   = query<any>('SELECT * FROM menu_items WHERE restaurantId = ? AND isActive = 1 ORDER BY sortOrder, id', [r.id]);

  const menuItems = rawItems.map((item: any) => ({
    ...item,
    images:       JSON.parse(item.images || '[]'),
    isActive:     Boolean(item.isActive),
    isVeg:        Boolean(item.isVeg),
    isBestseller: Boolean(item.isBestseller),
    categories: query<any>('SELECT categoryId FROM menu_item_categories WHERE menuItemId = ?', [item.id]),
    variants:   query('SELECT * FROM variants WHERE menuItemId = ? ORDER BY sortOrder, id', [item.id]),
    addons:     query('SELECT * FROM addons WHERE menuItemId = ?', [item.id]),
  }));

  res.json({
    restaurant: {
      ...r,
      enableDineIn:   Boolean(r.enableDineIn),
      enablePickup:   Boolean(r.enablePickup),
      enableDelivery: Boolean(r.enableDelivery),
      isGrid:         Boolean(r.isGrid),
    },
    categories,
    menuItems,
  });
});

export default router;
