import { useEffect, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, ImagePlus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, Category, MenuItem } from '../../api/client'

export default function MenuBuilder() {
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems]           = useState<MenuItem[]>([])
  const [loading, setLoading]       = useState(true)
  const [catModal, setCatModal]     = useState<{ open: boolean; editing?: Category }>({ open: false })
  const [itemModal, setItemModal]   = useState<{ open: boolean; editing?: MenuItem }>({ open: false })
  const [todaysSpecial, setTodaysSpecial] = useState('')
  const [savingSpecial, setSavingSpecial] = useState(false)

  const load = () => Promise.all([api.categories.list(), api.menuItems.list(), api.restaurant.get()])
    .then(([c, i, r]) => { setCategories(c); setItems(i); setTodaysSpecial((r as any).featuredSectionHeading || '') })

  const saveSpecial = async () => {
    setSavingSpecial(true)
    try {
      await api.restaurant.update({ featuredSectionHeading: todaysSpecial } as any)
      toast.success('Today\'s Special updated!')
    } catch (e: any) { toast.error(e.message) } finally { setSavingSpecial(false) }
  }

  useEffect(() => { load().finally(() => setLoading(false)) }, [])

  if (loading) return <div className="p-8 text-[#9A8070]">Loading...</div>

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-[#2D0A0A] mb-8">Menu Builder</h1>

      {/* Today's Special */}
      <div className="bg-white border border-[#DDD0B8] rounded-2xl p-6 mb-8 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">⭐</span>
          <h2 className="font-bold text-[#2D0A0A] text-lg">Today's Special</h2>
        </div>
        <p className="text-xs text-[#9A8070] mb-3">This appears as a highlighted banner on the customer menu.</p>
        <div className="flex gap-3">
          <input
            value={todaysSpecial}
            onChange={e => setTodaysSpecial(e.target.value)}
            placeholder="e.g. Chicken Biryani — Rs.180 today only!"
            className="flex-1 border border-[#DDD0B8] rounded-lg px-3 py-2.5 text-sm text-[#2D0A0A] focus:outline-none focus:ring-2 focus:ring-[#C8972F] bg-[#FBF7F2]"
          />
          <button onClick={saveSpecial} disabled={savingSpecial}
            className="px-5 py-2.5 bg-[#C8972F] hover:bg-[#B8871F] text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors">
            {savingSpecial ? 'Saving...' : 'Update'}
          </button>
        </div>
        {todaysSpecial && (
          <div className="mt-3 px-4 py-2 bg-[#FBF7F2] border-l-4 border-[#C8972F] rounded-r-lg">
            <p className="text-xs text-[#9A8070]">Preview:</p>
            <p className="text-sm font-semibold text-[#2D0A0A]">⭐ Today's Special: {todaysSpecial}</p>
          </div>
        )}
      </div>

      {/* Categories */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-[#6A5A52]">Categories</h2>
          <button onClick={() => setCatModal({ open: true })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#C8972F] text-white text-sm rounded-lg hover:bg-[#B8871F]">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.length === 0 && <p className="text-sm text-[#9A8070]">No categories yet</p>}
          {categories.map(c => (
            <div key={c.id} className="flex items-center gap-1.5 bg-white border border-[#DDD0B8] rounded-lg px-3 py-2">
              <span className="text-sm font-medium text-[#2D0A0A]">{c.name}</span>
              <button onClick={() => setCatModal({ open: true, editing: c })} className="text-[#9A8070] hover:text-[#2D0A0A] ml-1"><Pencil className="w-3 h-3" /></button>
              <button onClick={async () => { if (confirm('Delete?')) { await api.categories.delete(c.id); toast.success('Deleted'); load() } }} className="text-[#9A8070] hover:text-[#C8972F]"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      </section>

      {/* Menu Items */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-[#6A5A52]">Menu Items ({items.length})</h2>
          <button onClick={() => setItemModal({ open: true })}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#C8972F] text-white text-sm rounded-lg hover:bg-[#B8871F]">
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
        {items.length === 0 && <p className="text-sm text-[#9A8070] bg-white border border-[#DDD0B8] rounded-xl p-8 text-center">No items yet. Add categories first, then items.</p>}
        <div className="space-y-2">
          {items.map(item => (
            <div key={item.id} className={`bg-white border border-[#DDD0B8] rounded-xl p-4 flex items-center gap-4 transition-colors hover:border-[#C8A882] shadow-sm ${!item.isActive ? 'opacity-50' : ''}`}>
              {/* Thumbnail */}
              {item.images?.[0]
                ? <img src={item.images[0]} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0 bg-[#F2EBE0]" />
                : <div className="w-14 h-14 rounded-xl bg-[#F2EBE0] flex items-center justify-center shrink-0 text-[#9A8070]"><ImagePlus className="w-5 h-5" /></div>
              }
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[#2D0A0A]">{item.name}</span>
                  <span className="text-xs bg-[#F2EBE0] text-[#8A7060] px-2 py-0.5 rounded-full">{item.type}</span>
                  {(item.categoryIds || []).map((cid: string) => { const cat = categories.find(c => c.id === cid); return cat ? <span key={cid} className="text-xs bg-[#C8972F]/15 text-[#C8972F] px-2 py-0.5 rounded-full">{cat.name}</span> : null })}
                  {!item.isActive && <span className="text-xs bg-[#F2EBE0] text-[#9A8070] px-2 py-0.5 rounded-full">Inactive</span>}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-sm font-bold text-[#2D0A0A]">Rs.{item.price}</span>
                  {item.salePrice > 0 && <span className="text-xs text-green-600">Sale: Rs.{item.salePrice}</span>}
                  {item.description && <span className="text-xs text-[#9A8070] truncate max-w-xs">{item.description}</span>}
                </div>
                {item.variants.length > 0 && (
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {item.variants.map((v, i) => <span key={v.id || i} className="text-xs bg-blue-600/10 text-blue-600 px-2 py-0.5 rounded-full">{v.label} – Rs.{v.price}</span>)}
                  </div>
                )}
                {item.addons.length > 0 && (
                  <div className="flex gap-1 mt-1 flex-wrap">
                    {item.addons.map((a, i) => <span key={a.id || i} className="text-xs bg-[#7A8F58]/10 text-[#7A8F58] px-2 py-0.5 rounded-full">+{a.name} Rs.{a.price}</span>)}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={async () => { await api.menuItems.update(item.id, { isActive: !item.isActive }); load() }}>
                  {item.isActive ? <ToggleRight className="w-6 h-6 text-green-500" /> : <ToggleLeft className="w-6 h-6 text-[#B0A09A]" />}
                </button>
                <button onClick={() => setItemModal({ open: true, editing: item })} className="p-1.5 text-[#9A8070] hover:text-[#2D0A0A] transition-colors"><Pencil className="w-4 h-4" /></button>
                <button onClick={async () => { if (confirm('Delete item?')) { await api.menuItems.delete(item.id); toast.success('Deleted'); load() } }} className="p-1.5 text-[#9A8070] hover:text-[#C8972F] transition-colors"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {catModal.open  && <CatModal  editing={catModal.editing}  onClose={() => setCatModal({ open: false })}  onSave={load} />}
      {itemModal.open && <ItemModal editing={itemModal.editing} onClose={() => setItemModal({ open: false })} onSave={load} categories={categories} />}
    </div>
  )
}

// ─── shared input styles ────────────────────────────────────────────────────
// inp      → full-width, for standalone fields (name, description, price, etc.)
// inpBase  → NO w-full; use with flex-1 or an explicit width in flex rows
const inp     = 'w-full bg-white border border-[#DDD0B8] rounded-lg px-3 py-2 text-sm text-[#2D0A0A] placeholder-[#B0A09A] focus:outline-none focus:ring-2 focus:ring-[#C8972F]'
const inpBase = 'bg-white border border-[#DDD0B8] rounded-lg px-3 py-2 text-sm text-[#2D0A0A] placeholder-[#B0A09A] focus:outline-none focus:ring-2 focus:ring-[#C8972F]'

function F({ label, children }: any) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#8A7060] uppercase tracking-wider mb-1.5">{label}</label>
      {children}
    </div>
  )
}

// ─── Category Modal ──────────────────────────────────────────────────────────
function CatModal({ editing, onClose, onSave }: { editing?: Category; onClose: () => void; onSave: () => void }) {
  const [name, setName]     = useState(editing?.name || '')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!name.trim()) return
    setSaving(true)
    try {
      editing ? await api.categories.update(editing.id, { name }) : await api.categories.create(name)
      toast.success(editing ? 'Updated' : 'Created')
      onSave(); onClose()
    } catch (e: any) { toast.error(e.message) } finally { setSaving(false) }
  }
  return (
    <Modal title={editing ? 'Edit Category' : 'New Category'} onClose={onClose}>
      <input autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()}
        placeholder="e.g. Biryani" className={inp + ' mb-4'} />
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="px-4 py-2 text-sm text-[#8A7060] hover:text-[#2D0A0A] transition-colors">Cancel</button>
        <button onClick={save} disabled={saving} className="px-4 py-2 bg-[#C8972F] text-white text-sm font-semibold rounded-lg hover:bg-[#B8871F] disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
      </div>
    </Modal>
  )
}

// ─── Item Modal ──────────────────────────────────────────────────────────────
function ItemModal({ editing, categories, onClose, onSave }: { editing?: MenuItem; categories: Category[]; onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState<any>({
    name: editing?.name || '', description: editing?.description || '',
    price: editing?.price ?? 0, salePrice: editing?.salePrice ?? 0,
    type: editing?.type || 'simple', minOrder: editing?.minOrder ?? 1,
    isActive:     editing?.isActive ?? true,
    isVeg:        (editing as any)?.isVeg ?? true,
    isBestseller: (editing as any)?.isBestseller ?? false,
    categoryIds: editing?.categoryIds || [],
    variants: editing?.variants.map(v => ({ id: v.id, label: v.label, price: v.price })) || [],
    addons:   editing?.addons.map(a => ({ id: a.id, name: a.name,  price: a.price })) || [],
    images: editing?.images || [],
  })
  const [saving, setSaving] = useState(false)
  const imgRef = useRef<HTMLInputElement>(null)

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const updateVariant = (i: number, field: string, value: any) => {
    setForm((f: any) => {
      const vs = f.variants.map((v: any, idx: number) => idx === i ? { ...v, [field]: value } : v)
      return { ...f, variants: vs }
    })
  }

  const updateAddon = (i: number, field: string, value: any) => {
    setForm((f: any) => {
      const as = f.addons.map((a: any, idx: number) => idx === i ? { ...a, [field]: value } : a)
      return { ...f, addons: as }
    })
  }

  const handleImage = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = e => {
      const img = new Image()
      img.onload = () => {
        const MAX = 600
        const scale = Math.min(1, MAX / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width  = Math.round(img.width  * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        set('images', [canvas.toDataURL('image/jpeg', 0.75)])
      }
      img.src = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }

  const save = async () => {
    if (!form.name.trim()) { toast.error('Name required'); return }
    setSaving(true)
    try {
      editing ? await api.menuItems.update(editing.id, form) : await api.menuItems.create(form)
      toast.success(editing ? 'Item updated' : 'Item created')
      onSave(); onClose()
    } catch (e: any) { toast.error(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={editing ? 'Edit Item' : 'New Menu Item'} onClose={onClose} wide>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">

        <F label="Name *"><input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Egg Biryani" className={inp} /></F>
        <F label="Description"><textarea value={form.description} onChange={e => set('description', e.target.value)} rows={2} className={inp} /></F>

        {/* Photo upload */}
        <F label="Food Photo">
          <div className="flex items-center gap-3">
            {form.images?.[0] ? (
              <div className="relative shrink-0">
                <img src={form.images[0]} alt="preview" className="w-20 h-20 rounded-xl object-cover border border-[#DDD0B8]" />
                <button type="button" onClick={() => set('images', [])}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#C8972F] rounded-full flex items-center justify-center">
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <div onClick={() => imgRef.current?.click()}
                className="w-20 h-20 rounded-xl border-2 border-dashed border-[#C8A882] flex flex-col items-center justify-center cursor-pointer hover:border-[#C8972F] transition-colors">
                <ImagePlus className="w-6 h-6 text-[#B0A09A]" />
              </div>
            )}
            <div>
              <input ref={imgRef} type="file" accept="image/*" className="hidden" onChange={e => handleImage(e.target.files?.[0] || null)} />
              <button type="button" onClick={() => imgRef.current?.click()}
                className="px-3 py-1.5 bg-[#F2EBE0] hover:bg-[#E8DDD0] text-[#2D0A0A] text-xs rounded-lg transition-colors">
                {form.images?.[0] ? 'Change Photo' : 'Upload Photo'}
              </button>
              <p className="text-xs text-[#B0A09A] mt-1">JPG, PNG — shown on menu card</p>
            </div>
          </div>
        </F>

        <div className="grid grid-cols-2 gap-3">
          <F label="Price (Rs.)">
            <input type="number" min={0} value={form.price} onChange={e => set('price', +e.target.value)} onFocus={e => e.target.select()} className={inp} />
          </F>
          <F label="Sale Price (Rs.) — 0 = off">
            <input type="number" min={0} value={form.salePrice} onChange={e => set('salePrice', +e.target.value)} onFocus={e => e.target.select()} className={inp} />
          </F>
        </div>

        <F label="Type">
          <select value={form.type} onChange={e => set('type', e.target.value)} className={inp}>
            <option value="simple">Simple (fixed price)</option>
            <option value="variant">Variant (e.g. Half / Full)</option>
          </select>
        </F>

        <F label="Categories">
          <div className="flex flex-wrap gap-2">
            {categories.map(c => {
              const sel = form.categoryIds.includes(c.id)
              return (
                <button key={c.id} type="button"
                  onClick={() => set('categoryIds', sel ? form.categoryIds.filter((x: string) => x !== c.id) : [...form.categoryIds, c.id])}
                  className={`px-3 py-1 rounded-full text-sm border transition-colors ${sel ? 'bg-[#C8972F] text-white border-[#C8972F]' : 'border-[#C8A882] text-[#8A7060] hover:border-[#C8972F] hover:text-[#2D0A0A]'}`}>
                  {c.name}
                </button>
              )
            })}
          </div>
        </F>

        {/* Variants */}
        {form.type === 'variant' && (
          <F label="Variants — e.g. Half / Full with different prices">
            <div className="space-y-2">
              {form.variants.length > 0 && (
                <div className="flex gap-2 text-xs font-medium text-[#9A8070] px-1">
                  <span className="flex-1">Name (e.g. Half, Full, Small)</span>
                  <span className="w-28 shrink-0">Price (Rs.)</span>
                  <span className="w-6 shrink-0" />
                </div>
              )}
              {form.variants.map((v: any, i: number) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={v.label}
                    onChange={e => updateVariant(i, 'label', e.target.value)}
                    placeholder="e.g. Half"
                    className={inpBase + ' flex-1 min-w-0'}
                  />
                  <input
                    type="number" min={0}
                    value={v.price}
                    onChange={e => updateVariant(i, 'price', +e.target.value)}
                    onFocus={e => e.target.select()}
                    placeholder="0"
                    className={inpBase + ' w-28 shrink-0'}
                  />
                  <button
                    type="button"
                    onClick={() => set('variants', form.variants.filter((_: any, j: number) => j !== i))}
                    className="text-[#C8972F] hover:text-[#B8871F] shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set('variants', [...form.variants, { label: '', price: 0 }])}
                className="text-sm text-[#C8972F] flex items-center gap-1 mt-1">
                <Plus className="w-3.5 h-3.5" /> Add variant
              </button>
            </div>
          </F>
        )}

        {/* Add-ons */}
        <F label="Add-ons — optional extras the customer can add (e.g. Extra Cheese Rs.30)">
          <div className="space-y-2">
            {form.addons.length > 0 && (
              <div className="flex gap-2 text-xs font-medium text-[#9A8070] px-1">
                <span className="flex-1">Add-on name (e.g. Extra Raita)</span>
                <span className="w-28 shrink-0">Extra price (Rs.)</span>
                <span className="w-6 shrink-0" />
              </div>
            )}
            {form.addons.map((a: any, i: number) => (
              <div key={i} className="flex gap-2 items-center">
                <input
                  type="text"
                  value={a.name}
                  onChange={e => updateAddon(i, 'name', e.target.value)}
                  placeholder="e.g. Extra Raita"
                  className={inpBase + ' flex-1 min-w-0'}
                />
                <input
                  type="number" min={0}
                  value={a.price}
                  onChange={e => updateAddon(i, 'price', +e.target.value)}
                  onFocus={e => e.target.select()}
                  placeholder="0"
                  className={inpBase + ' w-28 shrink-0'}
                />
                <button
                  type="button"
                  onClick={() => set('addons', form.addons.filter((_: any, j: number) => j !== i))}
                  className="text-[#C8972F] hover:text-[#B8871F] shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => set('addons', [...form.addons, { name: '', price: 0 }])}
              className="text-sm text-[#C8972F] flex items-center gap-1 mt-1">
              <Plus className="w-3.5 h-3.5" /> Add add-on
            </button>
          </div>
        </F>

        {/* Veg / Non-veg */}
        <div>
          <p className="text-xs font-semibold text-[#8A7060] uppercase tracking-wider mb-2">Food Type</p>
          <div className="flex gap-3">
            <button type="button" onClick={() => set('isVeg', true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 text-sm font-medium transition-colors"
              style={form.isVeg ? { borderColor: '#16a34a', backgroundColor: '#f0fdf4', color: '#16a34a' } : { borderColor: '#e5e7eb', color: '#6b7280' }}>
              <span className="w-3 h-3 rounded-sm border-2 border-green-600 flex items-center justify-center"><span className="w-1.5 h-1.5 rounded-full bg-green-600" /></span>
              Veg
            </button>
            <button type="button" onClick={() => set('isVeg', false)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 text-sm font-medium transition-colors"
              style={!form.isVeg ? { borderColor: '#dc2626', backgroundColor: '#fef2f2', color: '#dc2626' } : { borderColor: '#e5e7eb', color: '#6b7280' }}>
              <span className="w-3 h-3 rounded-sm border-2 border-red-600 flex items-center justify-center"><span className="w-1.5 h-1.5 rounded-full bg-red-600" /></span>
              Non-Veg
            </button>
          </div>
        </div>

        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} className="w-4 h-4 accent-[#C8972F]" />
            <span className="text-sm text-[#6A5A52]">Active (visible on menu)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isBestseller} onChange={e => set('isBestseller', e.target.checked)} className="w-4 h-4 accent-[#C8972F]" />
            <span className="text-sm text-[#6A5A52]">⭐ Bestseller</span>
          </label>
        </div>

      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-[#DDD0B8] mt-4">
        <button onClick={onClose} className="px-4 py-2 text-sm text-[#8A7060] hover:text-[#2D0A0A] transition-colors">Cancel</button>
        <button onClick={save} disabled={saving} className="px-4 py-2 bg-[#C8972F] text-white text-sm font-semibold rounded-lg hover:bg-[#B8871F] disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Item'}
        </button>
      </div>
    </Modal>
  )
}

// ─── Modal shell ─────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, wide }: any) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className={`bg-white border border-[#DDD0B8] rounded-2xl shadow-2xl w-full ${wide ? 'max-w-lg' : 'max-w-sm'} p-6`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-[#2D0A0A]">{title}</h3>
          <button onClick={onClose} className="text-[#9A8070] hover:text-[#2D0A0A] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
