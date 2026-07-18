import { X, Package, User, Phone, MapPin, Hash } from 'lucide-react'

interface OrderItem {
  itemId: string
  name: string
  unitPrice: number
  variantLabel?: string
  addons?: { name: string; price: number }[]
  qty: number
  lineTotal: number
}

interface Props {
  order: any
  onClose: () => void
  restaurant?: any
}

function OrderTotal({ order, items }: { order: any; items: OrderItem[] }) {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0)
  const delivery = order.amount - subtotal
  return (
    <div className="border-t border-[#D4C5BC] pt-4 space-y-2">
      {delivery > 0 && (
        <div className="flex justify-between text-sm text-[#8A7A72]">
          <span>Delivery charge</span>
          <span>Rs.{delivery.toFixed(0)}</span>
        </div>
      )}
      <div className="flex justify-between text-base font-bold text-[#4A3A32]">
        <span>Total Paid</span>
        <span>Rs.{Number(order.amount).toFixed(0)}</span>
      </div>
      {order.gatewayPaymentId && (
        <p className="text-xs text-[#B0A09A] font-mono">Payment ID: {order.gatewayPaymentId}</p>
      )}
    </div>
  )
}

function parseItems(raw: any): OrderItem[] {
  try { return typeof raw === 'string' ? JSON.parse(raw) : (raw || []) }
  catch { return [] }
}

export default function OrderDetailModal({ order, onClose, restaurant }: Props) {
  const sendReadyMsg = () => {
    const phone = order.customerPhone?.replace(/\D/g, '')
    if (!phone) { alert('No customer phone number on this order'); return }
    const msg = `Hi ${order.customerName || 'there'}! Your order (${order.reference}) from ${restaurant?.name || 'us'} is ready! 🎉 Please collect your order.`
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank')
  }
  const items = parseItems(order.items)
  const statusColor: any = {
    paid:    'bg-green-600/15 text-green-700 border-green-600/30',
    failed:  'bg-[#C46A4B]/15 text-[#C46A4B] border-[#C46A4B]/30',
    created: 'bg-yellow-600/15 text-yellow-700 border-yellow-600/30',
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-[#D4C5BC] rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#D4C5BC] shrink-0">
          <div>
            <h2 className="font-bold text-[#4A3A32] text-lg">Order Detail</h2>
            <p className="text-xs text-[#9A8A82] font-mono mt-0.5">{order.reference}</p>
          </div>
          <button onClick={onClose} className="text-[#9A8A82] hover:text-[#4A3A32] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">

          {/* Status + meta */}
          <div className="flex flex-wrap gap-3 items-center">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${statusColor[order.status] || 'bg-[#EDE8E2] text-[#8A7A72] border-[#D4C5BC]'}`}>
              {order.status}
            </span>
            <span className="text-xs text-[#8A7A72] capitalize bg-[#EDE8E2] px-3 py-1 rounded-full">{order.orderType}</span>
            <span className="text-xs text-[#B0A09A]">{new Date(order.createdAt).toLocaleString()}</span>
            {order.restaurantName && (
              <span className="text-xs text-[#C46A4B] bg-[#C46A4B]/10 px-3 py-1 rounded-full">{order.restaurantName}</span>
            )}
          </div>

          {/* Customer info */}
          <div className="bg-[#F5F1EB] rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-[#9A8A82] uppercase tracking-wider mb-3">Customer</p>
            <div className="flex items-center gap-2 text-sm text-[#6A5A52]">
              <User className="w-3.5 h-3.5 text-[#9A8A82] shrink-0" />
              <span>{order.customerName || '-'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#6A5A52]">
              <Phone className="w-3.5 h-3.5 text-[#9A8A82] shrink-0" />
              <span>{order.customerPhone || '-'}</span>
            </div>
            {order.customerAddress && (
              <div className="flex items-start gap-2 text-sm text-[#6A5A52]">
                <MapPin className="w-3.5 h-3.5 text-[#9A8A82] shrink-0 mt-0.5" />
                <span>{order.customerAddress}</span>
              </div>
            )}
            {order.tableNumber && (
              <div className="flex items-center gap-2 text-sm text-[#6A5A52]">
                <Hash className="w-3.5 h-3.5 text-[#9A8A82] shrink-0" />
                <span>Table {order.tableNumber}</span>
              </div>
            )}
          </div>

          {/* Items */}
          <div>
            <p className="text-xs font-semibold text-[#9A8A82] uppercase tracking-wider mb-3">
              <Package className="w-3.5 h-3.5 inline mr-1.5" />
              Items Ordered
            </p>
            <div className="space-y-2">
              {items.length === 0 && <p className="text-[#B0A09A] text-sm">No item data available</p>}
              {items.map((item, i) => (
                <div key={i} className="bg-[#F5F1EB] rounded-xl px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#4A3A32] text-sm">{item.name}</p>
                      {item.variantLabel && (
                        <p className="text-xs text-[#8A7A72] mt-0.5">{item.variantLabel}</p>
                      )}
                      {item.addons && item.addons.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {item.addons.map((a, j) => (
                            <p key={j} className="text-xs text-[#9A8A82]">+ {a.name} {a.price > 0 ? `Rs.${a.price}` : ''}</p>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-[#9A8A82]">x{item.qty} @ Rs.{Number(item.unitPrice).toFixed(0)}</p>
                      <p className="font-semibold text-[#4A3A32] text-sm">Rs.{Number(item.lineTotal).toFixed(0)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Total */}
          <OrderTotal order={order} items={items} />
        </div>

        <div className="px-6 py-4 border-t border-[#D4C5BC] shrink-0 flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2.5 border border-[#D4C5BC] text-[#8A7A72] hover:text-[#4A3A32] hover:border-[#C8B5AD] text-sm font-medium rounded-xl transition-colors">
            Close
          </button>
          <button onClick={sendReadyMsg}
            className="flex-1 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
            Notify Ready
          </button>
        </div>
      </div>
    </div>
  )
}
