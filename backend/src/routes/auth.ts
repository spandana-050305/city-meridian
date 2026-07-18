import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { queryOne, run } from '../db';
import { signToken, requireAuth } from '../middleware/auth';

const router = Router();

const RegisterSchema = z.object({
  email:          z.string().email(),
  password:       z.string().min(6),
  restaurantName: z.string().min(1, 'Restaurant name is required'),
  restaurantSlug: z.string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Slug: only lowercase letters, numbers, hyphens'),
});

const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string(),
});

// POST /auth/register — creates owner user + restaurant in one step
router.post('/register', async (req, res) => {
  const p = RegisterSchema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }

  const { email, password, restaurantName, restaurantSlug } = p.data;

  if (queryOne('SELECT id FROM users WHERE email = ?', [email])) {
    res.status(409).json({ error: 'Email already registered' }); return;
  }
  if (queryOne('SELECT id FROM restaurants WHERE slug = ?', [restaurantSlug])) {
    res.status(409).json({ error: 'That URL is already taken — try another slug' }); return;
  }

  const hashed = await bcrypt.hash(password, 10);
  const { lastInsertRowid: userId } = run(
    'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
    [email, hashed, 'owner']
  );
  const { lastInsertRowid: restaurantId } = run(
    'INSERT INTO restaurants (ownerId, slug, name) VALUES (?, ?, ?)',
    [userId, restaurantSlug, restaurantName]
  );

  const token = signToken({ userId, role: 'owner', restaurantId });
  res.status(201).json({ token, userId, role: 'owner', email, restaurantId });
});

// POST /auth/login
router.post('/login', async (req, res) => {
  const p = LoginSchema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }

  const user = queryOne<{ id: number; email: string; password: string; role: string }>(
    'SELECT id, email, password, role FROM users WHERE email = ?',
    [p.data.email]
  );
  if (!user || !await bcrypt.compare(p.data.password, user.password)) {
    res.status(401).json({ error: 'Invalid email or password' }); return;
  }

  let restaurantId: number | undefined;
  if (user.role === 'owner') {
    const r = queryOne<{ id: number }>('SELECT id FROM restaurants WHERE ownerId = ? LIMIT 1', [user.id]);
    restaurantId = r?.id;
  }

  res.json({
    token: signToken({ userId: user.id, role: user.role as 'owner', restaurantId }),
    userId: user.id, role: user.role, email: user.email, restaurantId,
  });
});

// GET /auth/me
router.get('/me', requireAuth, (req, res) => {
  const user = queryOne<{ id: number; email: string; role: string }>(
    'SELECT id, email, role FROM users WHERE id = ?',
    [req.user!.userId]
  );
  res.json({ ...user, restaurantId: req.user!.restaurantId });
});

export default router;
