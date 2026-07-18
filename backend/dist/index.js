"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const os_1 = __importDefault(require("os"));
const db_1 = require("./db");
function getLanIp() {
    for (const ifaces of Object.values(os_1.default.networkInterfaces())) {
        for (const addr of ifaces || []) {
            if (addr.family === 'IPv4' && !addr.internal)
                return addr.address;
        }
    }
    return 'localhost';
}
const auth_1 = __importDefault(require("./routes/auth"));
const restaurants_1 = __importDefault(require("./routes/restaurants"));
const categories_1 = __importDefault(require("./routes/categories"));
const menuItems_1 = __importDefault(require("./routes/menuItems"));
const orders_1 = __importDefault(require("./routes/orders"));
const storefront_1 = __importDefault(require("./routes/storefront"));
(0, db_1.migrate)();
const app = (0, express_1.default)();
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
app.use((0, cors_1.default)({
    origin: (origin, cb) => {
        // Allow requests with no origin (mobile apps, curl, Axis Bank callbacks)
        if (!origin)
            return cb(null, true);
        if (origin === ALLOWED_ORIGIN || origin.startsWith('http://localhost'))
            return cb(null, true);
        cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));
// Security headers
app.use((0, helmet_1.default)({
    crossOriginEmbedderPolicy: false, // allow QR code images
    contentSecurityPolicy: false, // let frontend handle CSP
}));
// Rate limiting — protect login from brute force
const loginLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // max 10 login attempts per 15 min per IP
    message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});
// General API rate limit
const apiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000, // 1 minute
    max: 200, // 200 requests per minute per IP
    message: { error: 'Too many requests, slow down.' },
});
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ limit: '50mb', extended: true }));
app.use('/auth/login', loginLimiter);
app.use('/auth', auth_1.default);
app.use('/restaurants', restaurants_1.default);
app.use('/categories', categories_1.default);
app.use('/menu-items', menuItems_1.default);
app.use('/orders', apiLimiter, orders_1.default);
app.use('/r', storefront_1.default);
app.get('/health', (_req, res) => res.json({ ok: true, lanIp: getLanIp() }));
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`[server] http://localhost:${PORT}`));
