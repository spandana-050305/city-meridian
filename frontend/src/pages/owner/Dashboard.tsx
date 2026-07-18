import { useEffect, useState } from 'react'
import { ShoppingBag, CheckCircle, XCircle, Eye, Clock, QrCode, Download, Copy } from 'lucide-react'
import QRCode from 'qrcode'
import toast from 'react-hot-toast'
import { api, Order, Restaurant } from '../../api/client'
import { subscribeToOrders } from '../../api/client'
import { useAuth } from '../../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [orders, setOrders]         = useState<Order[]>([])
  const [loading, setLoading]       = useState(true)
  const [qrDataUrl, setQrDataUrl]   = useState<string>('')
  const [menuUrl, setMenuUrl]       = useState<string>('')

  useEffect(() => {
    api.restaurant.get()
      .then(r => {
        setRestaurant(r)
        const host    = window.location.hostname
        const port    = window.location.port ? `:${window.location.port}` : ''
        const url     = `${window.location.protocol}//${host}${port}/r/${r.slug}`
        setMenuUrl(url)
        QRCode.toDataURL(url, { width: 256, margin: 2, color: { dark: '#2D0A0A', light: '#FFFFFF' } })
          .then(setQrDataUrl)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // Real-time orders listener
  useEffect(() => {
    if (!user?.uid) return
    const unsub = subscribeToOrders(user.uid, setOrders)
    return unsub
  }, [user?.uid])

  if (loading) return <div className="p-8 text-[#9A8070]">Loading...</div>

  const paid    = orders.filter(o => o.status === 'paid').length
  const failed  = orders.filter(o => o.status === 'failed').length
  const pending = orders.filter(o => o.status === 'created').length

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#2D0A0A]">Digital Menu Hub</h1>
          <p className="text-[#8A7060] text-sm mt-1">Craft a culinary experience worth sharing.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Orders" value={orders.length} icon={<ShoppingBag className="w-5 h-5" />} color="blue" />
        <StatCard label="Paid"         value={paid}          icon={<CheckCircle className="w-5 h-5" />} color="green" />
        <StatCard label="Pending"      value={pending}       icon={<Clock className="w-5 h-5" />}       color="yellow" />
        <StatCard label="Failed"       value={failed}        icon={<XCircle className="w-5 h-5" />}     color="red" />
      </div>

      {/* QR Code + Share */}
      {restaurant && qrDataUrl && (
        <div className="bg-white border border-[#DDD0B8] rounded-2xl p-6 mb-8 flex flex-col sm:flex-row items-center gap-6 shadow-sm">
          <img src={qrDataUrl} alt="Menu QR Code" className="w-36 h-36 rounded-xl border border-[#DDD0B8]" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <QrCode className="w-5 h-5 text-[#C8972F]" />
              <h2 className="font-bold text-[#2D0A0A] text-lg">Your Menu QR Code</h2>
            </div>
            <p className="text-[#8A7060] text-sm mb-4">Customers scan this to open your menu instantly -- no app needed.</p>
            <div className="flex items-center gap-2 bg-[#FBF7F2] border border-[#DDD0B8] rounded-lg px-3 py-2 mb-4">
              <span className="text-[#8A7060] text-xs truncate flex-1 font-mono">{menuUrl}</span>
              <button
                onClick={() => { navigator.clipboard.writeText(menuUrl); toast.success('Link copied!') }}
                className="text-[#9A8070] hover:text-[#2D0A0A] transition-colors shrink-0"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-3">
              <a
                href={qrDataUrl} download={`${restaurant.slug}-qr.png`}
                className="flex items-center gap-2 px-4 py-2 bg-[#C8972F] hover:bg-[#B8871F] text-white text-sm font-semibold rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" /> Download QR
              </a>
              <a
                href={`/r/${restaurant.slug}`} target="_blank"
                className="flex items-center gap-2 px-4 py-2 bg-[#F2EBE0] hover:bg-[#E8DDD0] text-[#2D0A0A] text-sm rounded-xl transition-colors"
              >
                <Eye className="w-4 h-4" /> Preview Menu
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Restaurant card */}
      {restaurant && (
        <div className="bg-white border border-[#DDD0B8] rounded-2xl p-5 mb-8 flex items-center gap-4 shadow-sm">
          {restaurant.logo
            ? <img src={restaurant.logo} alt="logo" className="w-14 h-14 rounded-xl object-cover bg-[#F2EBE0]" />
            : <div className="w-14 h-14 rounded-xl bg-[#F2EBE0] flex items-center justify-center text-[#9A8070] text-xl font-bold">{restaurant.name[0]}</div>
          }
          <div className="flex-1 min-w-0">
            <p className="text-[#2D0A0A] font-bold text-lg truncate">{restaurant.name}</p>
            <p className="text-[#9A8070] text-sm truncate">/r/{restaurant.slug}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-600/15 text-green-700">Active</span>
            <a href={`/r/${restaurant.slug}`} target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F2EBE0] hover:bg-[#E8DDD0] text-[#2D0A0A] text-xs rounded-lg transition-colors">
              <Eye className="w-3.5 h-3.5" /> View
            </a>
          </div>
        </div>
      )}

      {/* Recent orders */}
      <div className="bg-white border border-[#DDD0B8] rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#DDD0B8] flex items-center justify-between">
          <h2 className="font-semibold text-[#2D0A0A]">Recent Orders</h2>
          <span className="text-xs text-[#9A8070]">{orders.length} total</span>
        </div>
        {orders.length === 0
          ? <p className="px-6 py-12 text-center text-[#B0A09A] text-sm">No orders yet. Share your menu link to get started!</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DDD0B8]">
                    {['Reference', 'Customer', 'Phone', 'Type', 'Amount', 'Status', 'Time'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-[#9A8070] uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE0]">
                  {orders.map(o => (
                    <tr key={o.id} className="hover:bg-[#FBF7F2] transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-[#9A8070]">{o.reference}</td>
                      <td className="px-5 py-3 font-medium text-[#2D0A0A]">{o.customerName}</td>
                      <td className="px-5 py-3 text-[#8A7060]">{o.customerPhone}</td>
                      <td className="px-5 py-3 capitalize text-[#8A7060]">{o.orderType}</td>
                      <td className="px-5 py-3 font-semibold text-[#2D0A0A]">{restaurant?.currencySymbol || 'Rs.'}{Number(o.amount).toFixed(0)}</td>
                      <td className="px-5 py-3"><StatusBadge s={o.status} /></td>
                      <td className="px-5 py-3 text-[#B0A09A] text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, color }: any) {
  const c: any = {
    blue:   { bg: 'bg-blue-600/10',   text: 'text-blue-600' },
    green:  { bg: 'bg-green-600/10',  text: 'text-green-600' },
    yellow: { bg: 'bg-yellow-600/10', text: 'text-yellow-600' },
    red:    { bg: 'bg-[#C8972F]/10',  text: 'text-[#C8972F]' },
  }
  return (
    <div className="bg-white border border-[#DDD0B8] rounded-2xl p-5 flex items-center gap-4 shadow-sm">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${c[color].bg} ${c[color].text}`}>{icon}</div>
      <div>
        <p className="text-2xl font-bold text-[#2D0A0A]">{value}</p>
        <p className="text-sm text-[#9A8070]">{label}</p>
      </div>
    </div>
  )
}

function StatusBadge({ s }: { s: string }) {
  const m: any = {
    paid:    'bg-green-600/15 text-green-700',
    failed:  'bg-[#C8972F]/15 text-[#C8972F]',
    created: 'bg-yellow-600/15 text-yellow-700',
  }
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${m[s] || 'bg-[#F2EBE0] text-[#8A7060]'}`}>{s}</span>
}
