import { Router } from 'express';
import { z } from 'zod';
import { query, queryOne, run } from '../db';
import { requireOwner } from '../middleware/auth';

const router = Router();
const Schema = z.object({ name: z.string().min(1), sortOrder: z.number().int().optional() });
const rid = (req: any) => req.user?.restaurantId as number | undefined;

router.get('/', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  res.json(query('SELECT * FROM categories WHERE restaurantId = ? ORDER BY sortOrder, id', [id]));
});

router.post('/', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const p = Schema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }
  const { lastInsertRowid } = run('INSERT INTO categories (restaurantId, name, sortOrder) VALUES (?, ?, ?)', [id, p.data.name, p.data.sortOrder ?? 0]);
  res.status(201).json(queryOne('SELECT * FROM categories WHERE id = ?', [lastInsertRowid]));
});

router.put('/:id', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const p = Schema.partial().safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }
  const fields = Object.entries(p.data).filter(([,v]) => v !== undefined).map(([k]) => `${k} = ?`);
  const values = Object.values(p.data).filter(v => v !== undefined);
  if (!fields.length) { res.status(400).json({ error: 'Nothing to update' }); return; }
  fields.push("updatedAt = datetime('now')");
  values.push(req.params.id, id);
  run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ? AND restaurantId = ?`, values);
  res.json(queryOne('SELECT * FROM categories WHERE id = ?', [req.params.id]));
});

router.delete('/:id', requireOwner, (req, res) => {
  const id = rid(req); if (!id) { res.status(400).json({ error: 'No restaurant' }); return; }
  const r = run('DELETE FROM categories WHERE id = ? AND restaurantId = ?', [req.params.id, id]);
  if (!r.changes) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

export default router;
