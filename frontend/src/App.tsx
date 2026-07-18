import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import DashboardLayout from './components/DashboardLayout'

// Restaurant owner pages
import Login       from './pages/owner/Login'
import Dashboard   from './pages/owner/Dashboard'
import MenuBuilder from './pages/owner/MenuBuilder'
import OwnerOrders from './pages/owner/Orders'
import Settings    from './pages/owner/Settings'

// Customer storefront
import RestaurantPage from './pages/storefront/RestaurantPage'
import MockPayment    from './pages/storefront/MockPayment'
import PaymentResult      from './pages/storefront/PaymentResult'
import OrderConfirmation from './pages/storefront/OrderConfirmation'

function PrivateRoute({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"          element={<Login />} />
      <Route path="/r/:slug"        element={<RestaurantPage />} />
      <Route path="/mock-payment"   element={<MockPayment />} />
      <Route path="/payment-result"     element={<PaymentResult />} />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />

      {/* Restaurant Owner */}
      <Route path="/dashboard" element={
        <PrivateRoute><DashboardLayout /></PrivateRoute>
      }>
        <Route index              element={<Dashboard />} />
        <Route path="menu"        element={<MenuBuilder />} />
        <Route path="orders"      element={<OwnerOrders />} />
        <Route path="settings"    element={<Settings />} />
      </Route>

      {/* Default */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </BrowserRouter>
    </AuthProvider>
  )
}
