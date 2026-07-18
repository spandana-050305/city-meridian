import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { api } from '../../api/client'

export default function OrderConfirmation() {
  const [params]  = useSearchParams()
  const ref    = params.get('ref') || ''
  const amount = Number(params.get('amount') || 0)
  const cur    = params.get('cur') || 'Rs.'
  const slug   = params.get('slug') || ''

  const [order, setOrder]     = useState<any>(null)
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    if (ref) api.orders.byRef(ref).then(setOrder).catch(() => null)
  }, [ref])

  useEffect(() => {
    if (!order?.restaurantUpiId || !amount) return
    const upiUrl = `upi://pay?pa=${encodeURIComponent(order.restaurantUpiId)}&pn=${encodeURIComponent(order.restaurantName || 'Restaurant')}&am=${amount}&cu=${order?.restaurantCurrencyCode || "INR"}`
    QRCode.toDataURL(upiUrl, { width: 220, margin: 1, color: { dark: '#4A3A32', light: '#FFFFFF' } })
      .then(setQrDataUrl)
      .catch(() => null)
  }, [order, amount])

  return (
    <div className="min-h-screen bg-[#F5F1EB] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-sm w-full">

        {/* Success */}
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h1 className="text-xl font-bold text-[#4A3A32] mb-1">Order Placed!</h1>
        <p className="text-gray-500 text-sm mb-1">Your order has been sent to the restaurant.</p>
        <p className="font-mono text-xs text-gray-400 mb-6">Ref: {ref}</p>

        {/* UPI QR Code */}
        {qrDataUrl ? (
          <div className="mb-6">
            <div className="flex items-center gap-2 justify-center text-sm font-semibold text-[#4A3A32] mb-3">
              <QrCode className="w-4 h-4 text-[#C46A4B]" />
              <span>Scan to Pay {cur}{amount}</span>
            </div>
            <div className="bg-[#F5F1EB] rounded-2xl p-4 inline-block">
              <img src={qrDataUrl} alt="UPI QR Code" className="w-48 h-48 mx-auto" />
            </div>
            <p className="text-xs text-gray-400 mt-2">UPI · {order?.restaurantUpiId}</p>
          </div>
        ) : (
          <div className="bg-[#F5F1EB] rounded-xl p-4 mb-6 text-left">
            <p className="text-sm font-medium text-[#4A3A32] mb-1">{cur}{amount} to pay</p>
            {order && <p className="text-xs text-gray-500">Status: {order.status}</p>}
          </div>
        )}

        {/* Back button */}
        <a href={slug ? `/r/${slug}` : '/'}
          className="block w-full py-2.5 text-center text-sm font-semibold text-white rounded-xl"
          style={{ backgroundColor: '#C46A4B' }}>
          Back to Menu
        </a>
      </div>
    </div>
  )
}
