import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Minus, X, MapPin, CheckSquare, Square } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, StorefrontData, MenuItem, CartItem } from '../../api/client'

export default function RestaurantPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [data, setData]           = useState<StorefrontData | null>(null)
  const [loading, setLoading]     = useState(true)
  const [cart, setCart]           = useState<CartItem[]>([])
  const [cartOpen, setCartOpen]   = useState(false)
  const [activeCat, setActiveCat]     = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<string>('all')
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [checkoutForm, setCheckoutForm] = useState({ name: '', phone: '', address: '', table: '', orderType: '' })
  const [placing, setPlacing]     = useState(false)
  const [dishModal, setDishModal] = useState<MenuItem | null>(null)

  useEffect(() => {
    if (!slug) return
    api.storefront.get(slug).then(d => {
      setData(d)
      if (d.categories.length) setActiveCat(d.categories[0].id)
      const r = d.restaurant
      const defaultType = r.enableDineIn ? 'dine-in' : r.enablePickup ? 'pickup' : r.enableDelivery ? 'delivery' : 'pickup'
      setCheckoutForm(f => ({ ...f, orderType: defaultType }))
    }).catch(() => toast.error('Restaurant not found')).finally(() => setLoading(false))
  }, [slug])

  if (loading) return (
    <div className="min-h-screen bg-[#FBF7F2] flex">
      {/* Category sidebar skeleton */}
      <div className="w-[72px] md:w-36 shrink-0 bg-white border-r border-[#EDE0CC] pt-4 flex flex-col gap-3 items-center">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="w-12 md:w-24 h-8 rounded-lg bg-[#E8DDD0] animate-pulse" />
        ))}
      </div>
      {/* Menu items skeleton */}
      <div className="flex-1 p-4 space-y-4">
        {/* Header skeleton */}
        <div className="h-8 w-48 bg-[#E8DDD0] rounded-lg animate-pulse mb-6" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex gap-3 bg-white rounded-xl p-3 shadow-sm">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 bg-[#E8DDD0] rounded animate-pulse" />
              <div className="h-3 w-1/2 bg-[#E8DDD0] rounded animate-pulse" />
              <div className="h-3 w-1/4 bg-[#E8DDD0] rounded animate-pulse" />
            </div>
            <div className="w-20 h-20 rounded-xl bg-[#E8DDD0] animate-pulse shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
  if (!data)   return <div className="min-h-screen flex items-center justify-center text-gray-400">Restaurant not found</div>

  const { restaurant: r, categories, menuItems } = data
  const cur = r.hideCurrencySymbol ? '' : (r.currencySymbol || 'Rs.')

  const catItems = activeCat ? menuItems.filter((i: any) => (i.categoryIds || []).includes(activeCat)) : menuItems
  const filteredItems = catItems.filter((i: any) => {
    if (activeFilter === 'veg')        return i.isVeg
    if (activeFilter === 'nonveg')     return !i.isVeg
    if (activeFilter === 'bestseller') return i.isBestseller
    if (activeFilter === 'offer')      return i.salePrice > 0
    return true
  })
  const cartCount  = cart.reduce((s, i) => s + i.qty, 0)
  const cartTotal  = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const isDelivery = checkoutForm.orderType === 'delivery'
  const deliveryFee = isDelivery ? (Number(r.shippingCharges) || 0) : 0
  const orderTotal  = cartTotal + deliveryFee

  const addToCart = (item: MenuItem, variantId?: string, variantLabel?: string, variantPrice?: number, addonIds?: string[], addonNames?: string[], addonExtra = 0) => {
    const price = (variantPrice ?? (item.salePrice > 0 ? item.salePrice : item.price)) + addonExtra
    setCart(c => {
      const existing = c.find(x => x.itemId === item.id && x.variantId === variantId && JSON.stringify(x.addonIds) === JSON.stringify(addonIds))
      if (existing) return c.map(x => x === existing ? { ...x, qty: x.qty + 1 } : x)
      return [...c, { itemId: item.id, name: item.name, price, qty: 1, variantId, variantLabel, addonIds, addonNames }]
    })
    toast.success(`${item.name} added!`, { duration: 1200 })
  }

  const updateQty = (idx: number, delta: number) => {
    setCart(c => c.map((x, i) => i === idx ? { ...x, qty: Math.max(0, x.qty + delta) } : x).filter(x => x.qty > 0))
  }

  const placeOrder = async () => {
    if (!checkoutForm.name.trim() || !checkoutForm.phone.trim()) { toast.error('Name and phone are required'); return }
    if (r.paymentMode === 'whatsapp' && !r.whatsapp?.trim()) { toast.error('Restaurant WhatsApp not configured. Please contact the restaurant directly.'); return }
    if (checkoutForm.orderType === 'delivery' && !checkoutForm.address.trim()) { toast.error('Delivery address is required'); return }
    if (r.minOrderPrice > 0 && orderTotal < r.minOrderPrice) { toast.error(`Minimum order is ${cur}${r.minOrderPrice}`); return }
    setPlacing(true)
    try {
      const res = await api.orders.create({
        restaurantSlug:  slug,
        items:           cart.map(i => ({ itemId: i.itemId, qty: i.qty, variantId: i.variantId, addonIds: i.addonIds })),
        orderType:       checkoutForm.orderType,
        customerName:    checkoutForm.name,
        customerPhone:   checkoutForm.phone,
        customerAddress: checkoutForm.address,
        tableNumber:     checkoutForm.table,
      })
      if (res.paymentMode === 'whatsapp') {
        const msg = buildWhatsAppMsg(res.order, cart, r, cur)
        window.open(`https://wa.me/${r.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank')
        setCart([]); setCheckoutOpen(false); setCartOpen(false)
        navigate(`/order-confirmation?ref=${res.order.reference}&amount=${res.order.amount}&cur=${encodeURIComponent(cur)}&slug=${slug}`)
      } else {
        navigate(`/mock-payment?orderId=${res.order.id}&ref=${res.order.reference}&amount=${res.order.amount}&cur=${encodeURIComponent(cur)}`)
      }
    } catch (e: any) { toast.error(e.message) } finally { setPlacing(false) }
  }

  return (
    <div style={{ backgroundColor: r.bgColor || '#F5F1EB', color: r.textColor || '#4A3A32' }} className="min-h-screen">

      {/* ── Sticky Navbar ───────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-between px-5 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          {r.logo
            ? <img src={r.logo} alt={r.name} className="w-10 h-10 rounded-full object-cover border-2 border-[#C8972F]" />
            : <div className="w-10 h-10 rounded-full bg-[#C8972F] flex items-center justify-center font-bold text-black text-lg">{r.name[0]}</div>
          }
          <span className="text-white font-bold text-lg tracking-wide hidden sm:block">{r.name}</span>
        </div>
        <div className="flex items-center gap-3">
          {(r.swiggy || r.zomato || r.instagram || r.facebook) && (
            <div className="hidden sm:flex gap-2">
              {r.swiggy    && <a href={r.swiggy}    target="_blank" className="text-white/70 hover:text-white text-xs transition-colors">Swiggy</a>}
              {r.zomato    && <a href={r.zomato}    target="_blank" className="text-white/70 hover:text-white text-xs transition-colors">Zomato</a>}
              {r.instagram && <a href={r.instagram} target="_blank" className="text-white/70 hover:text-white text-xs transition-colors">Instagram</a>}
            </div>
          )}
          <a href="#menu"
            className="px-4 py-1.5 rounded-full text-sm font-bold border-2 border-[#C8972F] text-[#C8972F] hover:bg-[#C8972F] hover:text-black transition-colors">
            Order Now
          </a>
        </div>
      </nav>

      {/* ── Hero Section ────────────────────────────────────────── */}
      <div className="relative w-full overflow-hidden" style={{ minHeight: '92vh' }}>
        {/* Background ambiance photo */}
        <img src="/ambiance.png" alt="City Meridian Ambiance" className="absolute inset-0 w-full h-full object-cover" />
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/55" />

        {/* Hero content */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center h-full px-6" style={{ minHeight: '92vh' }}>
          {r.logo && (
            <img src={r.logo} alt={r.name} className="w-28 h-28 rounded-full object-cover border-4 border-[#C8972F] shadow-2xl mb-6" />
          )}
          <p className="text-[#C8972F] uppercase tracking-[0.3em] text-base font-semibold mb-3">Welcome to</p>
          <h1 className="text-white font-extrabold tracking-wide mb-4" style={{ fontSize: 'clamp(3rem, 9vw, 6rem)', textShadow: '0 4px 24px rgba(0,0,0,0.5)' }}>
            {r.name}
          </h1>
          <div className="w-24 h-0.5 bg-[#C8972F] mx-auto mb-4" />
          <p className="text-white/80 text-xl font-light mb-10 tracking-wider italic">The Taste of Togetherness.</p>
          <a href="#menu"
            className="inline-flex items-center gap-2 px-8 py-3 bg-[#C8972F] hover:bg-[#B8871F] text-black font-bold text-lg rounded-full shadow-xl transition-all transform hover:scale-105">
            View Menu ↓
          </a>

          {/* Opening hours if set */}
          {r.contactDetails && (
            <p className="text-white/60 text-sm mt-8">{r.contactDetails}</p>
          )}
        </div>


      </div>

      {/* ── About / Story Section ──────────────────────────────── */}
      <div className="bg-[#1a0a00] py-16 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          {/* Decorative top */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="h-px w-12 bg-[#C8972F]/60" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#C8972F]" />
            <div className="h-px w-12 bg-[#C8972F]/60" />
          </div>

          <h3 className="text-white font-bold text-4xl mb-6 leading-snug tracking-wide">City Meridian</h3>

          <p className="text-white/70 text-lg leading-relaxed font-light" style={{ letterSpacing: '0.02em' }}>
            Every meal is crafted with passion and served with warmth. Combining authentic flavors, modern elegance,
            and heartfelt hospitality, we provide a dining experience that feels both luxurious and familiar.
            Our welcoming ambiance and carefully curated menu make every gathering special, creating moments of
            togetherness that you'll cherish long after the last bite.
          </p>

          {/* Decorative bottom */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <div className="h-px w-12 bg-[#C8972F]/60" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#C8972F]" />
            <div className="h-px w-12 bg-[#C8972F]/60" />
          </div>
        </div>
      </div>

      {/* ── Menu anchor ─────────────────────────────────────────── */}
      <div id="menu" className="bg-white border-b border-gray-200 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {r.logo && <img src={r.logo} alt={r.name} className="w-10 h-10 rounded-full object-cover border-2 border-[#C8972F]" />}
          <div>
            <h2 className="font-bold text-gray-900 text-lg">{r.name}</h2>
            <p className="text-xs text-gray-500">Our Menu</p>
          </div>
        </div>
        {(r.swiggy || r.zomato) && (
          <div className="flex gap-2">
            {r.swiggy && <a href={r.swiggy} target="_blank" className="px-3 py-1 bg-orange-100 text-orange-700 text-xs rounded-full font-medium">Swiggy</a>}
            {r.zomato && <a href={r.zomato} target="_blank" className="px-3 py-1 bg-red-100 text-red-700 text-xs rounded-full font-medium">Zomato</a>}
          </div>
        )}
      </div>

      {/* Today's Special Banner */}
      {r.featuredSectionHeading && (
        <div className="mx-3 mb-2 flex items-center gap-3 bg-gradient-to-r from-[#2D0A0A] to-[#5a1a1a] border border-[#C8972F] rounded-xl px-4 py-3 shadow-md">
          <span className="text-xl flex-shrink-0">⭐</span>
          <div>
            <p className="text-[#C8972F] text-sm font-bold uppercase tracking-widest mb-0.5">Today's Special</p>
            <p className="text-white font-semibold text-base">{r.featuredSectionHeading}</p>
          </div>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex gap-2 px-3 py-2 bg-white border-b overflow-x-auto">
        {[
          { id: 'all',        label: 'All' },
          { id: 'veg',        label: '🟢 Veg' },
          { id: 'nonveg',     label: '🔴 Non-Veg' },
          { id: 'bestseller', label: '⭐ Bestseller' },
          { id: 'offer',      label: '🏷️ Offers' },
        ].map(f => (
          <button key={f.id} onClick={() => setActiveFilter(f.id)}
            className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors"
            style={activeFilter === f.id
              ? { backgroundColor: r.catButtonColor || '#C46A4B', color: '#fff', borderColor: r.catButtonColor || '#C46A4B' }
              : { backgroundColor: '#fff', color: '#374151', borderColor: '#e5e7eb' }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Left sidebar categories + right items */}
      <div className="flex" style={{ minHeight: 'calc(100vh - 200px)' }}>

        {/* Category sidebar */}
        {categories.length > 0 && (
          <div className="w-[72px] md:w-36 shrink-0 bg-gray-50 border-r border-gray-200 sticky top-[64px] self-start overflow-y-auto" style={{ maxHeight: '100vh' }}>
            {categories.map(cat => {
              const count = menuItems.filter((i: any) => (i.categoryIds || []).includes(cat.id)).length
              const isActive = activeCat === cat.id
              return (
                <button key={cat.id} onClick={() => setActiveCat(cat.id)}
                  className="w-full text-left px-1.5 md:px-4 py-3 md:py-5 border-b border-gray-100 transition-colors"
                  style={{ backgroundColor: isActive ? '#fff' : 'transparent', borderLeft: isActive ? `3px solid ${r.catButtonColor || '#C46A4B'}` : '3px solid transparent' }}>
                  <p className="text-xs font-semibold leading-snug break-words" style={{ color: isActive ? (r.catButtonColor || '#C46A4B') : '#374151' }}>
                    {cat.name}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">({count})</p>
                </button>
              )
            })}
          </div>
        )}

        {/* Menu items */}
        <div className="flex-1 min-w-0 pb-56">
          {filteredItems.length === 0 && <p className="text-center text-gray-400 py-12">No items in this category</p>}
          {filteredItems.map(item => (
            <ItemCard key={item.id} item={item} r={r} cur={cur} onAdd={addToCart} cart={cart} onShowDetail={setDishModal} onUpdateQty={(id: string, delta: number) => {
              const idx = cart.findIndex(x => x.itemId === id)
              if (idx >= 0) updateQty(idx, delta)
            }} />
          ))}
        </div>

      </div>

      {/* ── Follow Us Footer ─────────────────────────────────── */}
      <div className="bg-white border-t border-gray-100 py-12 px-6 text-center">
        {/* Decorative lines */}
        <div className="flex items-center justify-center gap-3 mb-5">
          <div className="h-px w-16 bg-gray-300" />
          <div className="h-px w-4 bg-gray-400" />
        </div>

        <h2 className="text-2xl font-bold tracking-[0.25em] text-gray-800 mb-5">FOLLOW US</h2>

        {/* Chat icon */}
        <div className="flex justify-center mb-5 text-gray-400">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
        </div>

        <p className="text-xs text-gray-500 tracking-widest uppercase leading-relaxed max-w-xs mx-auto mb-6">
          Turn every meal into a scrumptious memory. Follow us on social media for more delicious updates.
        </p>

        {/* Social icons */}
        <div className="flex justify-center gap-6">
          {(r as any).facebook && (
            <a href={(r as any).facebook} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-blue-600 transition-colors">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            </a>
          )}
          {(r as any).instagram && (
            <a href={(r as any).instagram} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-pink-600 transition-colors">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
              </svg>
            </a>
          )}
          {(r as any).whatsapp && (
            <a href={"https://wa.me/" + (r as any).whatsapp.replace(/\D/g,'')} target="_blank" rel="noreferrer" className="text-gray-500 hover:text-green-600 transition-colors">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
            </a>
          )}
        </div>

        <p className="text-xs text-gray-300 mt-8 tracking-widest">© {new Date().getFullYear()} {r.name}</p>
      </div>

      {/* Dish detail modal */}
      {dishModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4" onClick={() => setDishModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            {/* Image */}
            {dishModal.images[0]
              ? <img src={dishModal.images[0]} alt={dishModal.name} className="w-full object-cover rounded-t-2xl" style={{ maxHeight: '280px' }} />
              : <div className="w-full h-40 bg-gray-100 rounded-t-2xl flex items-center justify-center text-5xl">🍽️</div>
            }
            <div className="p-5 space-y-3">
              {/* Veg badge + name */}
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-sm border-2 flex items-center justify-center shrink-0 mt-0.5"
                  style={{ borderColor: dishModal.isVeg ? '#16a34a' : '#dc2626' }}>
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: dishModal.isVeg ? '#16a34a' : '#dc2626' }} />
                </div>
                <div className="flex-1">
                  <h2 className="font-bold text-gray-900 text-xl leading-snug">{dishModal.name}</h2>
                  {dishModal.isBestseller && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold mt-1 inline-block">⭐ Bestseller</span>}
                </div>
              </div>
              {/* Price */}
              <div className="flex items-center gap-3">
                <span className="text-2xl font-bold text-gray-900">{cur}{dishModal.salePrice > 0 ? dishModal.salePrice : dishModal.price}</span>
                {dishModal.salePrice > 0 && <span className="text-base text-gray-400 line-through">{cur}{dishModal.price}</span>}
                {dishModal.salePrice > 0 && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">OFFER</span>}
              </div>
              {/* Description */}
              {dishModal.description && (
                <p className="text-gray-600 text-sm leading-relaxed">{dishModal.description}</p>
              )}
              {/* Variants info */}
              {dishModal.type === 'variant' && dishModal.variants?.length > 0 && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Available Sizes</p>
                  <div className="space-y-1">
                    {dishModal.variants.map((v: any) => (
                      <div key={v.id} className="flex justify-between text-sm text-gray-700">
                        <span>{v.label}</span><span className="font-semibold">{cur}{v.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Addons info */}
              {dishModal.addons?.length > 0 && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Add-ons Available</p>
                  <div className="space-y-1">
                    {dishModal.addons.map((a: any) => (
                      <div key={a.id} className="flex justify-between text-sm text-gray-700">
                        <span>{a.name}</span><span className="font-semibold">+{cur}{a.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Buttons */}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setDishModal(null)}
                  className="flex-1 py-3 border border-gray-200 text-gray-600 rounded-xl font-medium text-sm">
                  Close
                </button>
                <button onClick={() => { setDishModal(null) }}
                  className="flex-1 py-3 text-white font-semibold rounded-xl text-sm"
                  style={{ backgroundColor: r.itemButtonColor || '#C46A4B' }}
                  onClickCapture={() => {
                    const item = dishModal
                    setDishModal(null)
                    setTimeout(() => {
                      const el = document.getElementById('item-' + item.id)
                      if (el) { const btn = el.querySelector('button'); btn?.click() }
                    }, 100)
                  }}>
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating cart button */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-lg z-50">
          <button onClick={() => setCartOpen(true)}
            className="w-full py-3 text-white font-semibold rounded-xl flex items-center justify-between px-5"
            style={{ backgroundColor: r.itemButtonColor || '#C46A4B' }}>
            <span className="bg-white/20 px-2 py-0.5 rounded-lg text-sm">{cartCount} item{cartCount > 1 ? 's' : ''}</span>
            <span>View Cart</span>
            <span>{cur}{cartTotal.toFixed(0)}</span>
          </button>
        </div>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div className="flex-1 bg-black/40" onClick={() => setCartOpen(false)} />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b shrink-0">
              <h2 className="font-bold text-gray-900">Your Cart</h2>
              <button onClick={() => setCartOpen(false)}><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cart.map((ci, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-gray-900 truncate">{ci.name}</p>
                    {ci.variantLabel && <p className="text-xs text-gray-500">{ci.variantLabel}</p>}
                    {ci.addonNames?.length ? <p className="text-xs text-gray-400">+ {ci.addonNames.join(', ')}</p> : null}
                    <p className="text-sm font-semibold text-gray-800">{cur}{(ci.price * ci.qty).toFixed(0)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => updateQty(idx, -1)} className="w-7 h-7 rounded-full border flex items-center justify-center"><Minus className="w-3 h-3" /></button>
                    <span className="w-6 text-center text-sm font-medium">{ci.qty}</span>
                    <button onClick={() => updateQty(idx, +1)} className="w-7 h-7 rounded-full border flex items-center justify-center"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-5 py-4 border-t shrink-0">
              <div className="flex justify-between font-bold text-gray-900 mb-1"><span>Subtotal</span><span>{cur}{cartTotal.toFixed(0)}</span></div>
              {r.enableDelivery && r.shippingCharges > 0 && <p className="text-xs text-gray-400 mb-3">💡 Select Delivery at checkout — {cur}{r.shippingCharges} delivery fee applies</p>}
              <button onClick={() => { setCartOpen(false); setCheckoutOpen(true) }}
                className="w-full py-3 text-white font-semibold rounded-xl" style={{ backgroundColor: r.itemButtonColor || '#C46A4B' }}>
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Checkout</h2>
              <button onClick={() => setCheckoutOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="flex gap-2">
              {r.enableDineIn   && <Tab label="Dine-In"  val="dine-in"  active={checkoutForm.orderType} onClick={(v: string) => setCheckoutForm(f => ({ ...f, orderType: v }))} btnColor={r.itemButtonColor} />}
              {r.enablePickup   && <Tab label="Pickup"   val="pickup"   active={checkoutForm.orderType} onClick={(v: string) => setCheckoutForm(f => ({ ...f, orderType: v }))} btnColor={r.itemButtonColor} />}
              {r.enableDelivery && <Tab label="Delivery" val="delivery" active={checkoutForm.orderType} onClick={(v: string) => setCheckoutForm(f => ({ ...f, orderType: v }))} btnColor={r.itemButtonColor} />}
            </div>
            <input placeholder="Your name *" value={checkoutForm.name} onChange={e => setCheckoutForm(f => ({ ...f, name: e.target.value }))} className={cinp} />
            <input placeholder="Phone number *" value={checkoutForm.phone} onChange={e => setCheckoutForm(f => ({ ...f, phone: e.target.value }))} className={cinp} />
            {checkoutForm.orderType === 'delivery' && <input placeholder="Delivery address *" value={checkoutForm.address} onChange={e => setCheckoutForm(f => ({ ...f, address: e.target.value }))} className={cinp} />}
            {checkoutForm.orderType === 'dine-in'  && <input placeholder="Table number" value={checkoutForm.table} onChange={e => setCheckoutForm(f => ({ ...f, table: e.target.value }))} className={cinp} />}
            <div className="pt-2">
              <div className="flex justify-between text-sm text-gray-600 mb-1"><span>Subtotal</span><span>{cur}{cartTotal.toFixed(0)}</span></div>
              {isDelivery && <div className="flex justify-between text-sm text-gray-600 mb-1"><span>Delivery charge</span><span>{deliveryFee > 0 ? `${cur}${deliveryFee.toFixed(0)}` : 'Free'}</span></div>}
              <div className="flex justify-between font-bold text-gray-900"><span>Total</span><span>{cur}{orderTotal.toFixed(0)}</span></div>
            </div>
            <button onClick={placeOrder} disabled={placing}
              className="w-full py-3 text-white font-semibold rounded-xl disabled:opacity-50"
              style={{ backgroundColor: r.itemButtonColor || '#C46A4B' }}>
              {placing ? 'Placing...' : r.paymentMode === 'whatsapp' ? 'Order on WhatsApp' : 'Pay Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Item Card with variant + addon selection ──────────────────────────────────
function ItemCard({ item, r, cur, onAdd, cart, onUpdateQty, onShowDetail }: any) {
  const [step, setStep]                   = useState<'closed' | 'variant' | 'addon'>('closed')
  const [selectedVariant, setSelectedVariant] = useState<any>(null)
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([])

  const inCart    = cart.find((c: CartItem) => c.itemId === item.id)
  const basePrice = item.salePrice > 0 ? item.salePrice : item.price
  const hasAddons   = item.addons  && item.addons.length  > 0
  const hasVariants = item.type === 'variant' && item.variants && item.variants.length > 0
  const isCustomisable = hasVariants || hasAddons

  const openModal = () => {
    setSelectedVariant(null); setSelectedAddonIds([])
    if (hasVariants)      setStep('variant')
    else if (hasAddons)   setStep('addon')
    else                  { onAdd(item) }
  }
  const pickVariant = (v: any) => {
    setSelectedVariant(v)
    if (hasAddons) setStep('addon')
    else           { onAdd(item, v.id, v.label, v.price); setStep('closed') }
  }
  const toggleAddon = (id: string) =>
    setSelectedAddonIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])
  const confirmAddons = () => {
    const chosen     = item.addons.filter((a: any) => selectedAddonIds.includes(a.id))
    const addonExtra = chosen.reduce((s: number, a: any) => s + a.price, 0)
    const addonNames = chosen.map((a: any) => a.name)
    if (selectedVariant) onAdd(item, selectedVariant.id, selectedVariant.label, selectedVariant.price, selectedAddonIds, addonNames, addonExtra)
    else                 onAdd(item, undefined, undefined, basePrice, selectedAddonIds, addonNames, addonExtra)
    setStep('closed')
  }

  const btnColor = r.itemButtonColor || '#60a85a'

  return (
    <>
      {/* ── Horizontal card ─────────────────────────────────────── */}
      <div className="flex gap-4 px-4 py-5 bg-white border-b border-gray-100">

        {/* Left: text */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {/* Veg / non-veg dot */}
          <div className="w-4 h-4 rounded-sm border-2 flex items-center justify-center shrink-0 mb-0.5"
            style={{ borderColor: item.isVeg ? '#16a34a' : '#dc2626' }}>
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.isVeg ? '#16a34a' : '#dc2626' }} />
          </div>

          <h3 className="font-bold text-base text-gray-900 leading-snug cursor-pointer hover:text-[#C46A4B] transition-colors" onClick={() => onShowDetail(item)}>{item.name}</h3>

          <p className="font-semibold text-gray-900 text-base">{cur}{basePrice}
            {item.salePrice > 0 && <span className="text-xs text-gray-400 line-through ml-2">{cur}{item.price}</span>}
          </p>

          {item.description && (
            <p className="text-base text-gray-500 leading-relaxed line-clamp-3">{item.description}</p>
          )}
        </div>

        {/* Right: image + ADD button */}
        <div className="flex flex-col items-center shrink-0" style={{ width: '140px' }}>
          <div className="relative w-full rounded-xl overflow-hidden bg-gray-100 cursor-pointer" style={{ aspectRatio: '1/1' }} onClick={() => onShowDetail(item)}>
            {item.images[0]
              ? <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-3xl bg-gray-50">🍽️</div>
            }
          </div>

          {/* ADD / qty button below image */}
          <div className="-mt-4 z-10">
            {item.type === 'simple' && !hasAddons && inCart ? (
              <div className="flex items-center bg-white border-2 rounded-lg shadow-md overflow-hidden w-28" style={{ borderColor: btnColor }}>
                <button onClick={() => onUpdateQty(item.id, -1)} className="w-8 h-8 flex items-center justify-center font-bold text-lg" style={{ color: btnColor }}>−</button>
                <span className="w-7 text-center text-sm font-bold" style={{ color: btnColor }}>{inCart.qty}</span>
                <button onClick={() => onAdd(item)} className="w-8 h-8 flex items-center justify-center font-bold text-lg" style={{ color: btnColor }}>+</button>
              </div>
            ) : (
              <button onClick={openModal}
                className="w-28 h-9 bg-white border-2 rounded-lg shadow-md font-bold text-sm tracking-wider"
                style={{ borderColor: btnColor, color: btnColor }}>
                {inCart ? 'ADD +' : 'ADD'}
              </button>
            )}
          </div>
          {isCustomisable && <p className="text-xs text-gray-400 mt-1 text-center">Customisable</p>}
        </div>
      </div>

      {/* Modal — variant or addon step */}
      {step !== 'closed' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-sm p-5 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">{item.name}</h3>
                {step === 'addon' && selectedVariant && (
                  <p className="text-xs text-gray-500 mt-0.5">{selectedVariant.label} — {cur}{selectedVariant.price}</p>
                )}
              </div>
              <button onClick={() => setStep('closed')}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            {step === 'variant' && (
              <>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Choose a variant</p>
                <div className="space-y-2">
                  {item.variants.map((v: any) => (
                    <button key={v.id} onClick={() => pickVariant(v)}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-gray-200 hover:border-[#C46A4B] transition-colors">
                      <span className="font-medium text-gray-900">{v.label}</span>
                      <span className="font-bold text-gray-800">{cur}{v.price}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 'addon' && (
              <>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Add-ons (optional)</p>
                <div className="space-y-2 mb-4">
                  {item.addons.map((a: any) => {
                    const checked = selectedAddonIds.includes(a.id)
                    return (
                      <button key={a.id} onClick={() => toggleAddon(a.id)}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-colors"
                        style={{ borderColor: checked ? btnColor : '#e5e7eb', backgroundColor: checked ? btnColor + '12' : 'white' }}>
                        <div className="flex items-center gap-3">
                          {checked
                            ? <CheckSquare className="w-4 h-4" style={{ color: btnColor }} />
                            : <Square className="w-4 h-4 text-gray-400" />}
                          <span className="font-medium text-gray-900 text-sm">{a.name}</span>
                        </div>
                        <span className="font-semibold text-sm" style={{ color: btnColor }}>+{cur}{a.price}</span>
                      </button>
                    )
                  })}
                </div>
                <button onClick={confirmAddons} className="w-full py-3 text-white font-semibold rounded-xl" style={{ backgroundColor: btnColor }}>
                  Add to Cart
                  {selectedAddonIds.length > 0 && (
                    <span className="ml-2 text-white/80 text-sm">
                      ({cur}{((selectedVariant?.price ?? basePrice) + item.addons.filter((a: any) => selectedAddonIds.includes(a.id)).reduce((s: number, a: any) => s + a.price, 0)).toFixed(0)})
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function Tab({ label, val, active, onClick, btnColor }: any) {
  return (
    <button onClick={() => onClick(val)} className="flex-1 py-2 text-sm rounded-lg font-medium transition-colors"
      style={active === val ? { backgroundColor: btnColor || '#C46A4B', color: '#fff' } : { backgroundColor: '#f3f4f6', color: '#374151' }}>
      {label}
    </button>
  )
}

function buildWhatsAppMsg(order: any, cart: CartItem[], r: any, cur: string) {
  const lines = cart.map(i => {
    const addons = i.addonNames?.length ? ` + ${i.addonNames.join(', ')}` : ''
    return `- ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''}${addons} x${i.qty} = ${cur}${(i.price * i.qty).toFixed(0)}`
  })
  const upiLine = (r as any).upiId ? `\n\nPay via UPI: ${(r as any).upiId}` : ''
  return `New Order - ${r.name}\nRef: ${order.reference}\nType: ${order.orderType}\nCustomer: ${order.customerName} (${order.customerPhone})\n\n${lines.join('\n')}\n\nTotal: ${cur}${order.amount}${upiLine}`
}

const cinp = 'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500'
