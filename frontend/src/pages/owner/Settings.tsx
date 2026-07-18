import { useEffect, useRef, useState, FormEvent } from 'react'
import toast from 'react-hot-toast'
import { api, Restaurant } from '../../api/client'

const COLOR_FIELDS: [keyof Restaurant, string][] = [
  ['bgColor',         'Page Background'],
  ['textColor',       'Main Text'],
  ['itemBgColor',     'Item Card Background'],
  ['itemTextColor',   'Item Card Text'],
  ['itemButtonColor', 'Add Button Color'],
  ['catButtonColor',  'Category Tab Color'],
  ['catTextColor',    'Category Tab Text'],
]

const CURRENCIES = [
  { symbol: 'Rs.', label: 'Rs. (Indian Rupee)' },
  { symbol: '$',   label: '$ (US Dollar)' },
  { symbol: 'EUR', label: 'EUR (Euro)' },
  { symbol: 'GBP', label: 'GBP (British Pound)' },
  { symbol: 'JPY', label: 'JPY (Japanese Yen)' },
  { symbol: 'AED', label: 'AED (UAE Dirham)' },
]

export default function Settings() {
  const [form, setForm]       = useState<Partial<Restaurant>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const logoRef   = useRef<HTMLInputElement>(null)
  const bannerRef = useRef<HTMLInputElement>(null)

  useEffect(() => { api.restaurant.get().then(setForm).finally(() => setLoading(false)) }, [])

  const set = (k: keyof Restaurant, v: any) => setForm(f => ({ ...f, [k]: v }))

  const handleFile = (key: 'logo' | 'banner', file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      const img = new Image()
      img.onload = () => {
        const MAX = key === 'logo' ? 400 : 1200
        const scale = Math.min(1, MAX / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width  = Math.round(img.width  * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        set(key, canvas.toDataURL('image/jpeg', 0.80))
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true)
    try { await api.restaurant.update(form); toast.success('Settings saved!') }
    catch (e: any) { toast.error(e.message) } finally { setSaving(false) }
  }

  if (loading) return <div className="p-8 text-[#9A8070]">Loading...</div>

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-[#2D0A0A] mb-8">Settings</h1>
      <form onSubmit={save} className="space-y-8">

        {/* Restaurant Info */}
        <Sec title="Restaurant Info">
          <F label="Menu Name"><Inp value={form.name||''} onChange={v => set('name', v)} /></F>
          <F label="URL Slug (e.g. my-restaurant)">
            <Inp value={form.slug||''} onChange={v => set('slug', v)} pattern="[a-z0-9-]+" placeholder="my-restaurant" />
          </F>
        </Sec>

        {/* Contact */}
        <Sec title="Contact & Ordering">
          <div className="grid grid-cols-2 gap-4">
            <F label="WhatsApp Number">
              <Inp value={form.whatsapp||''} onChange={v => set('whatsapp', v)} placeholder="+91 9876543210" />
            </F>
            <F label="UPI ID (for payment QR)">
              <Inp value={form.upiId||''} onChange={v => set('upiId', v)} placeholder="restaurant@upi" />
            </F>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <F label="Currency Symbol">
              <select value={form.currencySymbol||'Rs.'} onChange={e => set('currencySymbol', e.target.value)} className={sel}>
                {CURRENCIES.map(c => <option key={c.symbol} value={c.symbol}>{c.label}</option>)}
              </select>
            </F>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={Boolean(form.hideCurrencySymbol)} onChange={e => set('hideCurrencySymbol', e.target.checked)} className="w-4 h-4 accent-[#C8972F]" />
            <span className="text-xs font-semibold text-[#8A7060] uppercase tracking-wider">Hide Currency Symbol on Menu</span>
          </label>
          <F label="Contact Details">
            <textarea
              value={form.contactDetails||''} onChange={e => set('contactDetails', e.target.value)}
              rows={3} placeholder="Phone, email, address shown on menu..."
              className="w-full bg-[#FBF7F2] border border-[#C8A882] rounded-lg px-3 py-2 text-sm text-[#2D0A0A] placeholder-[#B0A09A] focus:outline-none focus:ring-2 focus:ring-[#C8972F] resize-none"
            />
          </F>
          <div className="grid grid-cols-2 gap-4">
            <F label="Phone"><Inp value={form.phone||''} onChange={v => set('phone', v)} /></F>
            <F label="Country Code"><Inp value={form.countryCode||'+91'} onChange={v => set('countryCode', v)} /></F>
          </div>
        </Sec>

        {/* Images */}
        <Sec title="Restaurant Logo & Cover">
          <div className="grid grid-cols-2 gap-6">
            <F label="Restaurant Logo">
              <div className="flex flex-col gap-2">
                {form.logo && <img src={form.logo} alt="logo" className="w-20 h-20 rounded-xl object-cover bg-[#F2EBE0]" />}
                <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile('logo', e.target.files?.[0] || null)} />
                <button type="button" onClick={() => logoRef.current?.click()}
                  className="px-4 py-2 bg-[#F2EBE0] hover:bg-[#E8DDD0] text-[#2D0A0A] text-sm rounded-lg transition-colors text-left">
                  {form.logo ? 'Change Logo' : 'Choose File'}
                </button>
              </div>
            </F>
            <F label="Menu Cover Image (Optional)">
              <div className="flex flex-col gap-2">
                {form.banner && <img src={form.banner} alt="banner" className="w-full h-20 rounded-xl object-cover bg-[#F2EBE0]" />}
                <input ref={bannerRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile('banner', e.target.files?.[0] || null)} />
                <button type="button" onClick={() => bannerRef.current?.click()}
                  className="px-4 py-2 bg-[#F2EBE0] hover:bg-[#E8DDD0] text-[#2D0A0A] text-sm rounded-lg transition-colors text-left">
                  {form.banner ? 'Change Cover' : 'Choose File'}
                </button>
              </div>
            </F>
          </div>
        </Sec>

        {/* Theme Colors */}
        <Sec title="Theme Colors">
          <p className="text-xs text-[#9A8070] mb-4">Customize how your menu looks to customers.</p>
          <div className="grid grid-cols-2 gap-4">
            {COLOR_FIELDS.map(([key, label]) => (
              <F key={key} label={label}>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={(form[key] as string) || '#ffffff'}
                    onChange={e => set(key, e.target.value)}
                    className="w-10 h-10 rounded-lg border border-[#C8A882] cursor-pointer p-0.5 bg-[#FBF7F2]"
                  />
                  <Inp value={(form[key] as string) || ''} onChange={v => set(key, v)} placeholder="#ffffff" />
                </div>
              </F>
            ))}
          </div>
          <button type="button" onClick={() => {
            set('bgColor', '#FBF7F2'); set('textColor', '#2D0A0A')
            set('itemBgColor', '#F5D78A'); set('itemTextColor', '#2D0A0A')
            set('itemButtonColor', '#C8972F'); set('catButtonColor', '#7A8F58'); set('catTextColor', '#ffffff')
            toast.success('Colors reset to default')
          }} className="text-xs text-[#9A8070] underline mt-2">Reset to defaults</button>
        </Sec>

        {/* Payment */}
        <Sec title="Payment Mode">
          <div className="flex gap-3">
            {(['whatsapp','axis'] as const).map(mode => (
              <label key={mode} className={`flex-1 border-2 rounded-xl p-4 cursor-pointer transition-colors ${form.paymentMode===mode ? 'border-[#C8972F] bg-[#C8972F]/10' : 'border-[#DDD0B8] bg-[#FBF7F2]'}`}>
                <input type="radio" className="sr-only" value={mode} checked={form.paymentMode===mode} onChange={() => set('paymentMode', mode)} />
                <p className="font-semibold text-[#2D0A0A]">{mode==='whatsapp' ? 'WhatsApp Only' : 'Axis Bank'}</p>
                <p className="text-xs text-[#9A8070] mt-0.5">{mode==='whatsapp' ? 'Orders sent to WhatsApp' : 'Customer pays online'}</p>
              </label>
            ))}
          </div>
          {form.paymentMode === 'axis' && (
            <div className="space-y-3 mt-3 p-4 bg-amber-600/10 border border-amber-600/30 rounded-xl">
              <p className="text-xs text-amber-700">Fill these when you receive Axis Bank credentials (Stage 2).</p>
              <F label="API Key"><Inp value={form.axisApiKey||''} onChange={v => set('axisApiKey', v)} /></F>
              <F label="API Secret"><input type="password" value={form.axisApiSecret||''} onChange={e => set('axisApiSecret', e.target.value)} className={inp} /></F>
              <F label="Merchant ID"><Inp value={form.axisMerchantId||''} onChange={v => set('axisMerchantId', v)} /></F>
            </div>
          )}
        </Sec>

        {/* Order Types */}
        <Sec title="Order Types">
          <div className="space-y-3">
            {([['enableDineIn','Dine-In'],['enablePickup','Pickup'],['enableDelivery','Delivery']] as [keyof Restaurant, string][]).map(([k,l]) => (
              <label key={k} className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={Boolean(form[k])} onChange={e => set(k, e.target.checked)} className="w-4 h-4 accent-[#C8972F]" />
                <span className="text-sm text-[#6A5A52]">{l}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4 mt-3">
            <F label="Min Order (Rs.)"><input type="number" min={0} value={form.minOrderPrice||0} onChange={e => set('minOrderPrice', +e.target.value)} onFocus={e => e.target.select()} className={inp} /></F>
            <F label="Delivery Charge (Rs.)"><input type="number" min={0} value={form.shippingCharges||0} onChange={e => set('shippingCharges', +e.target.value)} onFocus={e => e.target.select()} className={inp} /></F>
          </div>
        </Sec>

        {/* Social Links */}
        <Sec title="Social Links">
          <div className="grid grid-cols-2 gap-4">
            {([['facebook','Facebook'],['instagram','Instagram'],['swiggy','Swiggy'],['zomato','Zomato']] as [keyof Restaurant, string][]).map(([k,l]) => (
              <F key={k} label={l}><Inp value={(form[k] as string)||''} onChange={v => set(k, v)} placeholder="https://..." /></F>
            ))}
          </div>
        </Sec>

        <button type="submit" disabled={saving}
          className="w-full py-3 bg-[#C8972F] hover:bg-[#B8871F] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  )
}

const inp = 'w-full bg-[#FBF7F2] border border-[#C8A882] rounded-lg px-3 py-2 text-sm text-[#2D0A0A] placeholder-[#B0A09A] focus:outline-none focus:ring-2 focus:ring-[#C8972F]'
const sel = 'w-full bg-[#FBF7F2] border border-[#C8A882] rounded-lg px-3 py-2 text-sm text-[#2D0A0A] focus:outline-none focus:ring-2 focus:ring-[#C8972F]'

function Inp({ value, onChange, placeholder, pattern }: { value: string; onChange: (v: string) => void; placeholder?: string; pattern?: string }) {
  return <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} pattern={pattern} className={inp} />
}

function Sec({ title, children }: any) {
  return (
    <div>
      <h2 className="text-xs font-bold text-[#9A8070] uppercase tracking-widest mb-4 pb-2 border-b border-[#DDD0B8]">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

function F({ label, children }: any) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#8A7060] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  )
}
