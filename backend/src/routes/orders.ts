import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { query, queryOne, run } from '../db';
import { requireOwner } from '../middleware/auth';

const router = Router();

const CartItemSchema = z.object({
  itemId:    z.number().int().positive(),
  qty:       z.number().int().positive(),
  variantId: z.number().int().positive().nullish(),
  addonIds:  z.array(z.number().int().positive()).nullish(),
});

const CreateSchema = z.object({
  restaurantSlug:  z.string(),
  items:           z.array(CartItemSchema).min(1),
  orderType:       z.enum(['dine-in', 'pickup', 'delivery']),
  customerName:    z.string().min(1),
  customerPhone:   z.string().min(1),
  customerAddress: z.string().optional(),
  tableNumber:     z.string().optional(),
});

// POST /orders
// SECURITY: browser sends only itemId+qty; server calculates price from DB
router.post('/', (req, res) => {
  const p = CreateSchema.safeParse(req.body);
  if (!p.success) { res.status(400).json({ error: p.error.flatten() }); return; }
  const d = p.data;

  const restaurant = queryOne<any>('SELECT * FROM restaurants WHERE slug = ? AND isActive = 1', [d.restaurantSlug]);
  if (!restaurant) { res.status(404).json({ error: 'Restaurant not found' }); return; }

  const typeMap: Record<string, string> = { 'dine-in': 'enableDineIn', pickup: 'enablePickup', delivery: 'enableDelivery' };
  if (!restaurant[typeMap[d.orderType]]) {
    res.status(400).json({ error: d.orderType + ' is not enabled for this restaurant' }); return;
  }

  let subtotal = 0;
  const snapshot: any[] = [];

  for (const ci of d.items) {
    const item = queryOne<any>('SELECT * FROM menu_items WHERE id = ? AND restaurantId = ? AND isActive = 1', [ci.itemId, restaurant.id]);
    if (!item) { res.status(400).json({ error: 'Item ' + ci.itemId + ' not available' }); return; }
    if (ci.qty < item.minOrder) { res.status(400).json({ error: 'Min order for ' + item.name + ' is ' + item.minOrder }); return; }

    let unitPrice = item.salePrice > 0 ? item.salePrice : item.price;
    let variantLabel: string | undefined;

    if (item.type === 'variant') {
      if (!ci.variantId) { res.status(400).json({ error: 'Pick a variant for ' + item.name }); return; }
      const v = queryOne<any>('SELECT * FROM variants WHERE id = ? AND menuItemId = ?', [ci.variantId, item.id]);
      if (!v) { res.status(400).json({ error: 'Invalid variant for ' + item.name }); return; }
      unitPrice = v.price;
      variantLabel = v.label;
    }

    let addonTotal = 0;
    const addonSnap: any[] = [];
    for (const aid of ci.addonIds ?? []) {
      const a = queryOne<any>('SELECT * FROM addons WHERE id = ? AND menuItemId = ?', [aid, item.id]);
      if (!a) { res.status(400).json({ error: 'Invalid addon for ' + item.name }); return; }
      addonTotal += a.price;
      addonSnap.push({ name: a.name, price: a.price });
    }

    const lineTotal = (unitPrice + addonTotal) * ci.qty;
    subtotal += lineTotal;
    snapshot.push({ itemId: item.id, name: item.name, unitPrice, variantLabel, addons: addonSnap, qty: ci.qty, lineTotal });
  }

  const delivery = d.orderType === 'delivery' ? (restaurant.shippingCharges || 0) : 0;
  const total = subtotal + delivery;
  if (restaurant.minOrderPrice > 0 && total < restaurant.minOrderPrice) {
    res.status(400).json({ error: 'Minimum order is ' + (restaurant.currencySymbol || 'Rs.') + restaurant.minOrderPrice }); return;
  }

  const reference = 'ORD-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const { lastInsertRowid } = run(
    'INSERT INTO orders (restaurantId,reference,items,amount,customerName,customerPhone,customerAddress,orderType,tableNumber) VALUES (?,?,?,?,?,?,?,?,?)',
    [restaurant.id, reference, JSON.stringify(snapshot), total, d.customerName, d.customerPhone, d.customerAddress ?? '', d.orderType, d.tableNumber ?? '']
  );

  const order = queryOne('SELECT * FROM orders WHERE id = ?', [lastInsertRowid]);
  res.status(201).json({
    order,
    paymentMode:    restaurant.paymentMode,
    mockPaymentUrl: restaurant.paymentMode === 'axis' ? '/mock-payment?orderId=' + lastInsertRowid + '&ref=' + reference + '&amount=' + total : null,
  });
});

// POST /orders/:id/mock-success
router.post('/:id/mock-success', (req, res) => {
  const order = queryOne<any>('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
  if (order.status !== 'created') { res.status(400).json({ error: 'Order already ' + order.status }); return; }
  run("UPDATE orders SET status='paid', gatewayPaymentId=?, updatedAt=datetime('now') WHERE id=?", ['MOCK-' + Date.now(), order.id]);
  res.json(queryOne('SELECT * FROM orders WHERE id = ?', [order.id]));
});

// POST /orders/:id/mock-fail
router.post('/:id/mock-fail', (req, res) => {
  const order = queryOne<any>('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
  if (order.status !== 'created') { res.status(400).json({ error: 'Order already ' + order.status }); return; }
  run("UPDATE orders SET status='failed', updatedAt=datetime('now') WHERE id=?", [order.id]);
  res.json(queryOne('SELECT * FROM orders WHERE id = ?', [order.id]));
});

// GET /orders/ref/:reference -- public lookup used by PaymentResult page
router.get('/ref/:reference', (req, res) => {
  const order = queryOne<any>('SELECT * FROM orders WHERE reference = ?', [req.params.reference]);
  if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
  const restaurant = queryOne<any>('SELECT name, slug, whatsapp, upiId FROM restaurants WHERE id = ?', [order.restaurantId]);
  res.json(Object.assign({}, order, {
    restaurantName:     restaurant ? restaurant.name     : null,
    restaurantSlug:     restaurant ? restaurant.slug     : null,
    restaurantWhatsapp: restaurant ? restaurant.whatsapp : null,
    restaurantUpiId:    restaurant ? restaurant.upiId    : null,
  }));
});

// GET /orders/mine -- owner sees their restaurant orders
router.get('/mine', requireOwner, (req, res) => {
  const restaurantId = req.user?.restaurantId;
  if (!restaurantId) { res.status(400).json({ error: 'No restaurant' }); return; }
  const qparams: any[] = [restaurantId];
  let sql = 'SELECT * FROM orders WHERE restaurantId = ?';
  if (req.query.status) { sql += ' AND status = ?'; qparams.push(req.query.status); }
  sql += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
  qparams.push(+(req.query.limit || 50), +(req.query.offset || 0));
  res.json(query(sql, qparams));
});

export default router;
