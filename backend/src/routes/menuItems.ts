import { Router } from 'express';
import { z } from 'zod';
import { query, queryOne, run } from '../db';
import { requireOwner } from '../middleware/auth';

const router = Router();
const rid = (req: any) => req.user?.restaurantId as number | undefined;

const VariantSchema = z.object({ label: z.string().min(1), price: z.number().min(0), sortOrder: z.number().int().optional() });
const AddonSchema   = z.object({ name: z.string().min(1), price: z.number().min(0) });
const ItemSchema    = z.object({
  name:        z.string().min(1),
  description: z.string().optional(),
  price:       z.number().min(0),
  salePrice:   z.number().min(0).optional(),
  images:      z.array(z.string()).optional(),
  type:        z.enum(['simple', 'variant']).optional(),
  minOrder:    z.number().int().min(1).optional(),
  isActive:      z.boolean().optional(),
  isVeg:         z.boolean().optional(),
  isBestseller:  z.boolean().optional(),
  sortOrder:     z.number().int().optional(),
  categoryIds: z.array(z.number().int()).optional(),
  variants:    z.array(VariantSchema).optional(),
  addons:      z.array(AddonSchema).optional(),
});

function enrich(item: any) {
  return {
    ...item,
    images:   JSON.parse(item.images || '[]'),
    isActive:     Boolean(item.isActive),
    isVeg:        Boolean(item.isVeg),
    isBestseller: Boolean(item.isBestseller),
    categories: query('SELECT mic.categoryId, c.name FROM menu_item_categories mic JOIN categories c ON c.id = mic.categoryId WHERE mic.menuItemId = ?', [item.id]),
    variants:   query('SELECT * FROM variants WHERE menuItemId = ? ORDER BY sortOrder, id', [item.id]),
    addons:     query('SELECT * FROM addons   WHERE menuItemId = ?', [item.id]),
  };
}

router.get('/', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  res.json(query<any>('SELECT * FROM menu_items WHERE restaurantId = ? ORDER BY sortOrder, id', [id]).map(enrich));
});

router.get('/:id', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const item = queryOne<any>('SELECT * FROM menu_items WHERE id = ? AND restaurantId = ?', [req.params.id, id]);
  if (!item) { res.status(404).json({ error: 'Not found' }); return; }
  res.json(enrich(item));
});

router.post('/', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const p = ItemSchema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }
  const d = p.data;
  const { lastInsertRowid: itemId } = run(
    'INSERT INTO menu_items (restaurantId,name,description,price,salePrice,images,type,minOrder,isActive,isVeg,isBestseller,sortOrder) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    [id, d.name, d.description??'', d.price, d.salePrice??0, JSON.stringify(d.images??[]), d.type??'simple', d.minOrder??1, d.isActive!==false?1:0, d.isVeg!==false?1:0, d.isBestseller?1:0, d.sortOrder??0]
  );
  d.categoryIds?.forEach(catId => run('INSERT OR IGNORE INTO menu_item_categories VALUES (?,?)', [itemId, catId]));
  d.variants?.forEach(v => run('INSERT INTO variants (menuItemId,label,price,sortOrder) VALUES (?,?,?,?)', [itemId, v.label, v.price, v.sortOrder??0]));
  d.addons?.forEach(a => run('INSERT INTO addons (menuItemId,name,price) VALUES (?,?,?)', [itemId, a.name, a.price]));
  res.status(201).json(enrich(queryOne<any>('SELECT * FROM menu_items WHERE id = ?', [itemId])!));
});

router.put('/:id', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  if (!queryOne('SELECT id FROM menu_items WHERE id = ? AND restaurantId = ?', [req.params.id, id])) {
    res.status(404).json({ error: 'Not found' }); return;
  }
  const p = ItemSchema.partial().safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }
  const d = p.data;

  const fields: string[] = []; const values: unknown[] = [];
  if (d.name        !== undefined) { fields.push('name=?');        values.push(d.name); }
  if (d.description !== undefined) { fields.push('description=?'); values.push(d.description); }
  if (d.price       !== undefined) { fields.push('price=?');       values.push(d.price); }
  if (d.salePrice   !== undefined) { fields.push('salePrice=?');   values.push(d.salePrice); }
  if (d.images      !== undefined) { fields.push('images=?');      values.push(JSON.stringify(d.images)); }
  if (d.type        !== undefined) { fields.push('type=?');        values.push(d.type); }
  if (d.minOrder    !== undefined) { fields.push('minOrder=?');    values.push(d.minOrder); }
  if (d.isActive      !== undefined) { fields.push('isActive=?');      values.push(d.isActive?1:0); }
  if (d.isVeg         !== undefined) { fields.push('isVeg=?');         values.push(d.isVeg?1:0); }
  if (d.isBestseller  !== undefined) { fields.push('isBestseller=?');  values.push(d.isBestseller?1:0); }
  if (d.sortOrder   !== undefined) { fields.push('sortOrder=?');   values.push(d.sortOrder); }
  if (fields.length) { fields.push("updatedAt=datetime('now')"); values.push(req.params.id, id); run(`UPDATE menu_items SET ${fields.join(',')} WHERE id=? AND restaurantId=?`, values); }

  if (d.categoryIds !== undefined) {
    run('DELETE FROM menu_item_categories WHERE menuItemId=?', [req.params.id]);
    d.categoryIds.forEach(catId => run('INSERT OR IGNORE INTO menu_item_categories VALUES (?,?)', [req.params.id, catId]));
  }
  if (d.variants !== undefined) {
    run('DELETE FROM variants WHERE menuItemId=?', [req.params.id]);
    d.variants.forEach(v => run('INSERT INTO variants (menuItemId,label,price,sortOrder) VALUES (?,?,?,?)', [req.params.id, v.label, v.price, v.sortOrder??0]));
  }
  if (d.addons !== undefined) {
    run('DELETE FROM addons WHERE menuItemId=?', [req.params.id]);
    d.addons.forEach(a => run('INSERT INTO addons (menuItemId,name,price) VALUES (?,?,?)', [req.params.id, a.name, a.price]));
  }

  res.json(enrich(queryOne<any>('SELECT * FROM menu_items WHERE id = ?', [req.params.id])!));
});

router.delete('/:id', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const r = run('DELETE FROM menu_items WHERE id=? AND restaurantId=?', [req.params.id, id]);
  if (!r.changes) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

export default router;
