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

export default function OrderDetailModal({ order, onClose }: Props) {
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

        <div className="px-6 py-4 border-t border-[#D4C5BC] shrink-0">
          <button onClick={onClose}
            className="w-full py-2.5 border border-[#D4C5BC] text-[#8A7A72] hover:text-[#4A3A32] hover:border-[#C8B5AD] text-sm font-medium rounded-xl transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
