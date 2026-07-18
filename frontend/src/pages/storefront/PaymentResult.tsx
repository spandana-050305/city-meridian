import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle, XCircle, MessageCircle } from 'lucide-react'
import { api } from '../../api/client'

function tryParseItems(raw: any) {
  try { return typeof raw === 'string' ? JSON.parse(raw) : (raw || []) }
  catch { return [] }
}

function goBack(slug: string | null, steps: number) {
  if (slug) { window.location.href = `/r/${slug}`; return }
  window.history.go(-steps)
}

export default function PaymentResult() {
  const [params] = useSearchParams()
  const status   = params.get('status')
  const ref      = params.get('ref') || ''
  const amount   = Number(params.get('amount') || 0)
  const cur      = params.get('cur') || 'Rs.'
  const [order, setOrder] = useState<any>(null)
  const [waSent, setWaSent] = useState(false)

  useEffect(() => {
    if (ref) {
      api.orders.byRef(ref).then(setOrder).catch(() => null)
    }
  }, [ref])

  useEffect(() => {
    if (status === 'success' && order && !waSent) {
      setWaSent(true)
      const items = tryParseItems(order.items)
      const lines = items.map((i: any) =>
        `* ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ''} x${i.qty} = Rs.${(i.lineTotal ?? i.unitPrice * i.qty).toFixed(0)}`
      ).join('\n')
      const msg = `Payment Confirmed - ${order.restaurantName || 'Restaurant'}\nRef: ${ref}\nType: ${order.orderType}\nCustomer: ${order.customerName} (${order.customerPhone})\n\n${lines}\n\nTotal: ${cur}${amount}`
      if (order.restaurantWhatsapp) {
        const wa = order.restaurantWhatsapp.replace(/\D/g, '')
        window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank')
      }
    }
  }, [status, order, waSent, cur, amount])

  const slug = order?.restaurantSlug || null

  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">Payment Successful!</h1>
          <p className="text-gray-500 text-sm mb-1">Your order has been placed.</p>
          <p className="font-mono text-xs text-gray-400 mb-6">Ref: {ref}</p>
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-sm text-green-800 font-medium mb-1">{cur}{amount} paid</p>
            {order && <p className="text-xs text-green-600">Status: {order.status}</p>}
          </div>
          {order?.restaurantWhatsapp && (
            <div className="flex items-center gap-2 justify-center text-sm text-gray-500 mb-6">
              <MessageCircle className="w-4 h-4 text-green-600" />
              <span>WhatsApp confirmation sent</span>
            </div>
          )}
          <button
            onClick={() => goBack(slug, 3)}
            className="block w-full py-2.5 text-center text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50"
          >
            Back to Menu
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-8 h-8 text-red-500" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-1">Payment Failed</h1>
        <p className="text-gray-500 text-sm mb-6">Your payment was cancelled or failed. No charges were made.</p>
        <button
          onClick={() => window.history.back()}
          className="w-full py-2.5 bg-red-600 text-white font-medium rounded-xl hover:bg-red-700 text-sm mb-3"
        >
          Try Again
        </button>
        <button
          onClick={() => goBack(slug, 2)}
          className="block w-full py-2.5 text-center text-sm text-gray-600"
        >
          Back to Menu
        </button>
      </div>
    </div>
  )
}
