"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.signToken = void 0;
exports.requireAuth = requireAuth;
exports.requireOwner = requireOwner;
exports.requireAdmin = requireAdmin;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const signToken = (p) => jsonwebtoken_1.default.sign(p, SECRET, { expiresIn: '7d' });
exports.signToken = signToken;
const verifyToken = (t) => jsonwebtoken_1.default.verify(t, SECRET);
exports.verifyToken = verifyToken;
function requireAuth(req, res, next) {
    const h = req.headers.authorization;
    if (!h?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }
    try {
        req.user = (0, exports.verifyToken)(h.slice(7));
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}
// Owner routes: only 'owner' role. Admin has separate /admin/* routes.
function requireOwner(req, res, next) {
    requireAuth(req, res, () => {
        if (req.user?.role !== 'owner') {
            res.status(403).json({ error: 'Owner access required' });
            return;
        }
        next();
    });
}
function requireAdmin(req, res, next) {
    requireAuth(req, res, () => {
        if (req.user?.role !== 'admin') {
            res.status(403).json({ error: 'Admin access required' });
            return;
        }
        next();
    });
}
