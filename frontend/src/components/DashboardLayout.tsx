import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, Settings, ShoppingBag, LogOut,
  Menu, X, Bell,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'

const navItems = [
  { to: '/dashboard',          icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/dashboard/menu',     icon: BookOpen,        label: 'Menu Builder' },
  { to: '/dashboard/orders',   icon: ShoppingBag,     label: 'Orders' },
  { to: '/dashboard/settings', icon: Settings,        label: 'Settings' },
]

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen]           = useState(true)
  const [pendingOrders, setPending] = useState(0)

  useEffect(() => {
    const fetchPending = () =>
      api.orders.mine({ status: 'created', limit: 50 })
        .then(orders => setPending(orders.length))
        .catch(() => {})
    fetchPending()
    const t = setInterval(fetchPending, 30_000)
    return () => clearInterval(t)
  }, [])

  const doLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FBF7F2]">

      {/* Sidebar */}
      <aside className={`${open ? 'w-56' : 'w-0 overflow-hidden'} transition-all duration-200 bg-[#2D0A0A] flex flex-col shrink-0`}>
        {/* Brand */}
        <div className="border-b border-[#1A0000] shrink-0">
          <img src="/banner.png" alt="City Meridian" className="w-full h-24 object-cover object-top" />
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to === '/dashboard'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#C8972F]/20 text-[#F5D78A] border border-[#C8972F]/30'
                    : 'text-[#C8A882] hover:text-[#FBF7F2] hover:bg-[#1A0000]'
                }`
              }>
              <Icon className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
              {label === 'Orders' && pendingOrders > 0 && (
                <span className="ml-auto bg-[#C8972F] text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {pendingOrders}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="px-3 py-4 border-t border-[#1A0000]">
          <p className="text-xs text-[#C8A882] truncate px-1 mb-2">{user?.email}</p>
          <button onClick={doLogout}
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-[#C8A882] hover:bg-[#1A0000] hover:text-[#FBF7F2] transition-colors">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-[#2D0A0A] px-4 py-3 flex items-center gap-3 border-b border-[#1A0000] shrink-0">
          <button onClick={() => setOpen(o => !o)}
            className="text-[#C8A882] hover:text-white transition-colors">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex-1" />
          {pendingOrders > 0 && (
            <NavLink to="/dashboard/orders"
              className="flex items-center gap-1.5 bg-[#C8972F]/20 border border-[#C8972F]/30 text-[#F5D78A] text-xs font-medium px-3 py-1.5 rounded-full hover:bg-[#C8972F]/30 transition-colors">
              <Bell className="w-3.5 h-3.5" />
              {pendingOrders} new order{pendingOrders > 1 ? 's' : ''}
            </NavLink>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-[#FBF7F2]">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
