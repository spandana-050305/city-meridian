import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import os from 'os';
import { migrate } from './db';

function getLanIp(): string {
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const addr of ifaces || []) {
      if (addr.family === 'IPv4' && !addr.internal) return addr.address;
    }
  }
  return 'localhost';
}

import authRouter        from './routes/auth';
import restaurantsRouter from './routes/restaurants';
import categoriesRouter  from './routes/categories';
import menuItemsRouter   from './routes/menuItems';
import ordersRouter      from './routes/orders';
import storefrontRouter  from './routes/storefront';

migrate();

const app = express();
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, Axis Bank callbacks)
    if (!origin) return cb(null, true);
    if (origin === ALLOWED_ORIGIN || origin.startsWith('http://localhost')) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Security headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,  // allow QR code images
  contentSecurityPolicy: false,       // let frontend handle CSP
}));

// Rate limiting — protect login from brute force
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                    // max 10 login attempts per 15 min per IP
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API rate limit
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200,             // 200 requests per minute per IP
  message: { error: 'Too many requests, slow down.' },
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use('/auth/login',  loginLimiter);
app.use('/auth',        authRouter);
app.use('/restaurants', restaurantsRouter);
app.use('/categories',  categoriesRouter);
app.use('/menu-items',  menuItemsRouter);
app.use('/orders',      apiLimiter, ordersRouter);
app.use('/r',           storefrontRouter);

app.get('/health', (_req, res) => res.json({ ok: true, lanIp: getLanIp() }));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[server] http://localhost:${PORT}`));
