import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, onSnapshot, serverTimestamp, Timestamp,
  setDoc, limit
} from 'firebase/firestore'
import { db, auth } from '../firebase'

// ── Helpers ──────────────────────────────────────────────────────────────────

function uid() { return auth.currentUser?.uid || '' }

function genId() { return Math.random().toString(36).slice(2, 10) }

function toDate(ts: any): string {
  if (!ts) return ''
  if (ts instanceof Timestamp) return ts.toDate().toISOString()
  return String(ts)
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface Restaurant {
  id: string; slug: string; name: string; phone: string; whatsapp: string;
  countryCode: string; address: string; facebook: string; instagram: string;
  swiggy: string; zomato: string; logo: string; banner: string;
  paymentMode: 'whatsapp' | 'axis'; axisApiKey: string; axisApiSecret: string; axisMerchantId: string;
  currencyCode: string; currencySymbol: string;
  enableDineIn: boolean; enablePickup: boolean; enableDelivery: boolean;
  minOrderPrice: number; shippingCharges: number;
  featuredSectionHeading: string; contactDetails: string;
  hideCurrencySymbol: boolean; upiId: string;
  isGrid: number; enableMobileBottomNav: number;
  bgColor: string; textColor: string; itemBgColor: string; itemTextColor: string;
  itemButtonColor: string; catButtonColor: string; catTextColor: string;
}

export interface Category { id: string; name: string; sortOrder: number; restaurantId: string }

export interface Variant { id?: string; label: string; price: number }
export interface Addon   { id?: string; name: string; price: number }

export interface MenuItem {
  id: string; name: string; description: string; price: number; salePrice: number;
  images: string[]; type: 'simple' | 'variant'; minOrder: number; isActive: boolean;
  isVeg: boolean; isBestseller: boolean; sortOrder: number;
  categoryIds: string[];
  variants: Variant[]; addons: Addon[];
}

export interface Order {
  id: string; reference: string; items: string; amount: number;
  status: 'created' | 'paid' | 'failed'; customerName: string;
  customerPhone: string; customerAddress: string; orderType: string;
  tableNumber: string; createdAt: string;
}

export interface CartItem {
  itemId: string; name: string; price: number; qty: number;
  variantId?: string; variantLabel?: string; addonIds?: string[]; addonNames?: string[];
}

export interface StorefrontData { restaurant: Restaurant; categories: Category[]; menuItems: MenuItem[] }

// ── Default restaurant data ───────────────────────────────────────────────────

const DEFAULT_RESTAURANT: Omit<Restaurant, 'id'> = {
  slug: 'city-meridian', name: 'City Meridian', phone: '', whatsapp: '',
  countryCode: '+91', address: '', facebook: '', instagram: '',
  swiggy: '', zomato: '', logo: '', banner: '/banner.png',
  paymentMode: 'whatsapp', axisApiKey: '', axisApiSecret: '', axisMerchantId: '',
  currencyCode: 'INR', currencySymbol: 'Rs.',
  enableDineIn: true, enablePickup: true, enableDelivery: false,
  minOrderPrice: 0, shippingCharges: 0,
  featuredSectionHeading: '', contactDetails: '',
  hideCurrencySymbol: false, upiId: '',
  isGrid: 0, enableMobileBottomNav: 0,
  bgColor: '#FBF7F2', textColor: '#2D0A0A',
  itemBgColor: '#F5D78A', itemTextColor: '#2D0A0A',
  itemButtonColor: '#C8972F', catButtonColor: '#7A8F58', catTextColor: '#ffffff',
}

// ── Restaurant ────────────────────────────────────────────────────────────────

async function getRestaurant(): Promise<Restaurant> {
  const userId = uid()
  if (!userId) throw new Error('Not authenticated')
  const snap = await getDoc(doc(db, 'restaurants', userId))
  if (!snap.exists()) {
    // Create default restaurant on first login
    await setDoc(doc(db, 'restaurants', userId), DEFAULT_RESTAURANT)
    return { id: userId, ...DEFAULT_RESTAURANT }
  }
  return { id: snap.id, ...snap.data() } as Restaurant
}

async function updateRestaurant(data: Partial<Restaurant>): Promise<Restaurant> {
  const userId = uid()
  if (!userId) throw new Error('Not authenticated')
  const { id, ...rest } = data as any
  await updateDoc(doc(db, 'restaurants', userId), rest)
  return getRestaurant()
}

// ── Categories ────────────────────────────────────────────────────────────────

async function listCategories(): Promise<Category[]> {
  const userId = uid()
  if (!userId) return []
  const q = query(collection(db, 'categories'), where('restaurantId','==',userId))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Category))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name))
}

async function createCategory(name: string, sortOrder = 0): Promise<Category> {
  const userId = uid()
  const ref = await addDoc(collection(db, 'categories'), { restaurantId: userId, name, sortOrder, createdAt: serverTimestamp() })
  return { id: ref.id, restaurantId: userId, name, sortOrder }
}

async function updateCategory(id: string, data: any): Promise<Category> {
  await updateDoc(doc(db, 'categories', id), data)
  const snap = await getDoc(doc(db, 'categories', id))
  return { id: snap.id, ...snap.data() } as Category
}

async function deleteCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', id))
}

// ── Menu Items ────────────────────────────────────────────────────────────────

async function listMenuItems(): Promise<MenuItem[]> {
  const userId = uid()
  if (!userId) return []
  const q = query(collection(db, 'menuItems'), where('restaurantId','==',userId))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name))
}

async function createMenuItem(data: any): Promise<MenuItem> {
  const userId = uid()
  const variants = (data.variants || []).map((v: any) => ({ id: v.id || genId(), label: v.label, price: v.price }))
  const addons   = (data.addons   || []).map((a: any) => ({ id: a.id || genId(), name: a.name,  price: a.price }))
  const ref = await addDoc(collection(db, 'menuItems'), {
    restaurantId: userId, createdAt: serverTimestamp(),
    isActive: true, isVeg: true, isBestseller: false,
    salePrice: 0, minOrder: 1, sortOrder: 0, type: 'simple',
    images: [], categoryIds: [],
    description: '', ...data, variants, addons
  })
  const snap = await getDoc(ref)
  return { id: snap.id, ...snap.data() } as MenuItem
}

async function updateMenuItem(id: string, data: any): Promise<MenuItem> {
  const payload = { ...data }
  if (Array.isArray(payload.variants)) {
    payload.variants = payload.variants.map((v: any) => ({ id: v.id || genId(), label: v.label, price: v.price }))
  }
  if (Array.isArray(payload.addons)) {
    payload.addons = payload.addons.map((a: any) => ({ id: a.id || genId(), name: a.name, price: a.price }))
  }
  await updateDoc(doc(db, 'menuItems', id), payload)
  const snap = await getDoc(doc(db, 'menuItems', id))
  return { id: snap.id, ...snap.data() } as MenuItem
}

async function deleteMenuItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'menuItems', id))
}

// ── Orders ────────────────────────────────────────────────────────────────────

async function createOrder(data: any): Promise<{ order: Order; paymentMode: string }> {
  const userId = uid() || ''
  // Load restaurant to get prices (security: price from DB not client)
  const restSnap = await getDocs(query(collection(db, 'restaurants'), where('slug','==',data.restaurantSlug)))
  if (restSnap.empty) throw new Error('Restaurant not found')
  const restaurant = { id: restSnap.docs[0].id, ...restSnap.docs[0].data() } as any

  // Load all menu items in parallel and calculate total server-side
  const itemSnaps = await Promise.all(data.items.map((ci: any) => getDoc(doc(db, 'menuItems', ci.itemId))))
  let subtotal = 0
  const snapshot: any[] = []
  for (let idx = 0; idx < data.items.length; idx++) {
    const ci = data.items[idx]
    const itemSnap = itemSnaps[idx]
    if (!itemSnap.exists()) throw new Error('Item not found: ' + ci.itemId)
    const item = { id: itemSnap.id, ...itemSnap.data() } as any
    if (!item.isActive) throw new Error(item.name + ' is not available')
    let unitPrice = item.salePrice > 0 ? item.salePrice : item.price
    let variantLabel: string | undefined
    if (item.type === 'variant' && ci.variantId) {
      const v = item.variants?.find((x: any) => x.id === ci.variantId)
      if (v) { unitPrice = v.price; variantLabel = v.label }
    }
    let addonTotal = 0
    const addonSnap: any[] = []
    for (const aid of ci.addonIds ?? []) {
      const a = item.addons?.find((x: any) => x.id === aid)
      if (a) { addonTotal += a.price; addonSnap.push({ name: a.name, price: a.price }) }
    }
    const lineTotal = (unitPrice + addonTotal) * ci.qty
    subtotal += lineTotal
    snapshot.push({ itemId: item.id, name: item.name, unitPrice, variantLabel, addons: addonSnap, qty: ci.qty, lineTotal })
  }
  const delivery = data.orderType === 'delivery' ? (Number(restaurant.shippingCharges) || 0) : 0
  const total = subtotal + delivery
  if (restaurant.minOrderPrice > 0 && total < restaurant.minOrderPrice) {
    throw new Error('Minimum order is ' + (restaurant.currencySymbol || 'Rs.') + restaurant.minOrderPrice)
  }

  const reference = 'ORD-' + Date.now() + '-' + Math.random().toString(36).slice(2,8).toUpperCase()
  const orderRef = await addDoc(collection(db, 'orders'), {
    restaurantId: restaurant.id,
    reference, items: JSON.stringify(snapshot), amount: total,
    status: 'created',
    customerName: data.customerName, customerPhone: data.customerPhone,
    customerAddress: data.customerAddress || '', orderType: data.orderType,
    tableNumber: data.tableNumber || '',
    createdAt: serverTimestamp(),
  })
  const orderSnap = await getDoc(orderRef)
  const order = { id: orderSnap.id, ...orderSnap.data(), createdAt: new Date().toISOString() } as Order
  return { order, paymentMode: restaurant.paymentMode || 'whatsapp' }
}

async function getOrderByRef(reference: string): Promise<any> {
  const q = query(collection(db, 'orders'), where('reference','==',reference), limit(1))
  const snap = await getDocs(q)
  if (snap.empty) throw new Error('Order not found')
  const order = { id: snap.docs[0].id, ...snap.docs[0].data() } as any
  // Get restaurant info
  const restSnap = await getDoc(doc(db, 'restaurants', order.restaurantId))
  const rest = restSnap.exists() ? restSnap.data() as any : null
  return {
    ...order,
    createdAt: toDate(order.createdAt),
    restaurantName:     rest?.name     || null,
    restaurantSlug:     rest?.slug     || null,
    restaurantWhatsapp: rest?.whatsapp || null,
    restaurantUpiId:    rest?.upiId    || null,
  }
}

async function getMyOrders(params?: any): Promise<Order[]> {
  const userId = uid()
  const q = query(collection(db, 'orders'), where('restaurantId','==',userId), limit(params?.limit || 50))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: toDate((d.data() as any).createdAt) } as Order))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

// Real-time orders listener for dashboard
export function subscribeToOrders(restaurantId: string, callback: (orders: Order[]) => void) {
  const q = query(collection(db, 'orders'), where('restaurantId','==',restaurantId), limit(50))
  return onSnapshot(q, snap => {
    const orders = snap.docs.map(d => ({ id: d.id, ...d.data(), createdAt: toDate((d.data() as any).createdAt) } as Order))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    callback(orders)
  })
}

// ── Storefront (public, no auth) ──────────────────────────────────────────────

async function fetchStorefrontFromFirestore(slug: string): Promise<StorefrontData> {
  const q = query(collection(db, 'restaurants'), where('slug','==',slug), limit(1))
  const snap = await getDocs(q)
  if (snap.empty) throw new Error('Restaurant not found')
  const restaurant = { id: snap.docs[0].id, ...snap.docs[0].data() } as Restaurant

  const catQ = query(collection(db, 'categories'), where('restaurantId','==',restaurant.id))
  const itemQ = query(collection(db, 'menuItems'), where('restaurantId','==',restaurant.id), where('isActive','==',true))
  const [catSnap, itemSnap] = await Promise.all([getDocs(catQ), getDocs(itemQ)])

  const categories = catSnap.docs.map(d => ({ id: d.id, ...d.data() } as Category))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name))
  const menuItems = itemSnap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name))
  return { restaurant, categories, menuItems }
}

const CACHE_KEY = (slug: string) => `storefront_${slug}`
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

export async function getStorefront(slug: string): Promise<StorefrontData> {
  // Return cached data instantly if fresh, then refresh in background
  try {
    const raw = sessionStorage.getItem(CACHE_KEY(slug))
    if (raw) {
      const { data, ts } = JSON.parse(raw)
      if (Date.now() - ts < CACHE_TTL) {
        // Serve cache immediately and refresh in background
        fetchStorefrontFromFirestore(slug).then(fresh => {
          sessionStorage.setItem(CACHE_KEY(slug), JSON.stringify({ data: fresh, ts: Date.now() }))
        }).catch(() => {})
        return data as StorefrontData
      }
    }
  } catch {}
  // No valid cache — fetch fresh
  const fresh = await fetchStorefrontFromFirestore(slug)
  try { sessionStorage.setItem(CACHE_KEY(slug), JSON.stringify({ data: fresh, ts: Date.now() })) } catch {}
  return fresh
}


// ── API surface ───────────────────────────────────────────────────────────────

export const api = {
  restaurant: {
    get:    getRestaurant,
    update: updateRestaurant,
  },
  categories: {
    list:   listCategories,
    create: createCategory,
    update: updateCategory,
    delete: deleteCategory,
  },
  menuItems: {
    list:   listMenuItems,
    create: createMenuItem,
    update: updateMenuItem,
    delete: deleteMenuItem,
  },
  orders: {
    create:   createOrder,
    getByRef: getOrderByRef,
    byRef:    getOrderByRef,
    list:     getMyOrders,
    mine:     getMyOrders,
  },
  storefront: {
    get: getStorefront,
  },
}
