import { useEffect, useState } from 'react'
import { Order, Restaurant } from '../../api/client'
import { subscribeToOrders, api } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import OrderDetailModal from '../../components/OrderDetailModal'

export default function OwnerOrders() {
  const { user } = useAuth()
  const [orders, setOrders]       = useState<Order[]>([])
  const [loading, setLoading]     = useState(true)
  const [selected, setSelected]   = useState<Order | null>(null)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)

  useEffect(() => {
    api.restaurant.get().then(setRestaurant).catch(() => null)
  }, [])

  useEffect(() => {
    if (!user?.uid) return
    const unsub = subscribeToOrders(user.uid, (data) => {
      setOrders(data)
      setLoading(false)
    })
    return unsub
  }, [user?.uid])

  if (loading) return <div className="p-8 text-[#9A8070]">Loading...</div>

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-[#2D0A0A] mb-6">Orders <span className="text-[#9A8070] font-normal text-lg">({orders.length})</span></h1>
      {orders.length === 0
        ? <p className="text-sm text-[#9A8070] bg-white border border-[#DDD0B8] rounded-2xl p-12 text-center shadow-sm">No orders yet. Share your menu link to get started!</p>
        : (
          <div className="bg-white border border-[#DDD0B8] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DDD0B8]">
                    {['Reference','Customer','Phone','Type','Amount','Status','Date'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-[#9A8070] uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EBE0]">
                  {orders.map(o => (
                    <tr key={o.id} onClick={() => setSelected(o)}
                      className="hover:bg-[#FBF7F2] transition-colors cursor-pointer">
                      <td className="px-5 py-3 font-mono text-xs text-[#9A8070] whitespace-nowrap">{o.reference}</td>
                      <td className="px-5 py-3 font-medium text-[#2D0A0A] whitespace-nowrap">{o.customerName}</td>
                      <td className="px-5 py-3 text-[#8A7060] whitespace-nowrap">{o.customerPhone}</td>
                      <td className="px-5 py-3 capitalize text-[#8A7060] whitespace-nowrap">{o.orderType}</td>
                      <td className="px-5 py-3 font-semibold text-[#2D0A0A] whitespace-nowrap">{restaurant?.currencySymbol || 'Rs.'}{Number(o.amount).toFixed(0)}</td>
                      <td className="px-5 py-3 whitespace-nowrap"><StatusBadge s={o.status} /></td>
                      <td className="px-5 py-3 text-[#B0A09A] text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[#B0A09A] text-center py-3">Click any row to view order details</p>
          </div>
        )}
      {selected && <OrderDetailModal order={selected} onClose={() => setSelected(null)} restaurant={restaurant} />}
    </div>
  )
}

function StatusBadge({ s }: { s: string }) {
  const m: any = {
    paid:    'bg-green-600/15 text-green-700',
    failed:  'bg-[#C8972F]/15 text-[#C8972F]',
    created: 'bg-yellow-600/15 text-yellow-700',
  }
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${m[s] || 'bg-[#F2EBE0] text-[#8A7060]'}`}>{s}</span>
}
