import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  userId: number;
  role: 'owner' | 'admin';
  restaurantId?: number;
}

declare global {
  namespace Express {
    interface Request { user?: AuthPayload; }
  }
}

const SECRET = process.env.JWT_SECRET || 'dev-secret';

export const signToken = (p: AuthPayload) => jwt.sign(p, SECRET, { expiresIn: '7d' });
export const verifyToken = (t: string) => jwt.verify(t, SECRET) as AuthPayload;

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) { res.status(401).json({ error: 'Unauthorized' }); return; }
  try { req.user = verifyToken(h.slice(7)); next(); }
  catch { res.status(401).json({ error: 'Invalid token' }); }
}

// Owner routes: only 'owner' role. Admin has separate /admin/* routes.
export function requireOwner(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'owner') {
      res.status(403).json({ error: 'Owner access required' }); return;
    }
    next();
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') { res.status(403).json({ error: 'Admin access required' }); return; }
    next();
  });
}
