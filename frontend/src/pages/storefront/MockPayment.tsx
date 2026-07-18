import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { CreditCard, X, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase'

export default function MockPayment() {
  const [params]   = useSearchParams()
  const navigate   = useNavigate()
  const [paying, setPaying]     = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const orderId = params.get('orderId') || ''
  const ref     = params.get('ref') || ''
  const amount  = Number(params.get('amount') || 0)
  const cur     = params.get('cur') || 'Rs.'

  if (!orderId) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Invalid payment link.
      </div>
    )
  }

  const handlePay = async () => {
    setPaying(true)
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'paid' })
      navigate(`/payment-result?status=success&orderId=${orderId}&ref=${ref}&amount=${amount}&cur=${encodeURIComponent(cur)}`)
    } catch (e: any) {
      toast.error(e.message)
      setPaying(false)
    }
  }

  const handleCancel = async () => {
    setCancelling(true)
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'failed' })
      navigate(`/payment-result?status=failed&ref=${ref}&cur=${encodeURIComponent(cur)}`)
    } catch (e: any) {
      toast.error(e.message)
      setCancelling(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg overflow-hidden">

        {/* Header */}
        <div className="bg-blue-600 px-6 py-5 text-white">
          <div className="flex items-center gap-3 mb-1">
            <Lock className="w-4 h-4 opacity-80" />
            <span className="text-xs opacity-80">Secure Payment</span>
          </div>
          <p className="text-2xl font-bold">{cur}{amount.toFixed(2)}</p>
          <p className="text-sm opacity-75 mt-0.5">Order #{ref}</p>
        </div>

        {/* Mock card form */}
        <div className="px-6 py-6 space-y-4">
          <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <span className="text-xs">⚠️ Demo mode — no real money is charged</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Card Number</label>
            <div className="relative">
              <input defaultValue="4111 1111 1111 1111" readOnly
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 text-gray-500 pr-10" />
              <CreditCard className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Expiry</label>
              <input defaultValue="12/26" readOnly className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 text-gray-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">CVV</label>
              <input defaultValue="•••" readOnly className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 text-gray-500" />
            </div>
          </div>

          <button onClick={handlePay} disabled={paying || cancelling}
            className="w-full py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors">
            {paying ? 'Processing…' : `Pay ${cur}${amount.toFixed(2)}`}
          </button>

          <button onClick={handleCancel} disabled={paying || cancelling}
            className="w-full py-2.5 text-gray-500 text-sm hover:text-gray-700 flex items-center justify-center gap-1.5 transition-colors">
            <X className="w-4 h-4" /> Cancel payment
          </button>
        </div>

        <div className="px-6 pb-4 text-center">
          <p className="text-xs text-gray-400">Powered by Axis Bank · Stage 1 Mock</p>
        </div>
      </div>
    </div>
  )
}
