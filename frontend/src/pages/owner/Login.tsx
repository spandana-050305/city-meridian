import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import toast from 'react-hot-toast'
import { auth } from '../../firebase'

const inp = 'w-full px-3 py-2.5 bg-[#FBF7F2] border border-[#C8A882] rounded-lg text-sm text-[#2D0A0A] placeholder-[#B0A09A] focus:outline-none focus:ring-2 focus:ring-[#C8972F] focus:border-transparent'

export default function Login() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err: any) {
      const msg = err.code === 'auth/invalid-credential' ? 'Invalid email or password' : err.message
      toast.error(msg)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FBF7F2] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.png" alt="City Meridian" className="w-28 h-28 mx-auto mb-4 object-contain" />
        </div>
        <div className="bg-white rounded-2xl border border-[#DDD0B8] p-7 shadow-sm">
          <h2 className="text-[#2D0A0A] font-semibold text-lg mb-6">Welcome Back</h2>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#8A7A72] uppercase tracking-wider mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                placeholder="you@example.com" className={inp} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8A7A72] uppercase tracking-wider mb-1.5">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                placeholder="••••••••" className={inp} />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-[#C8972F] hover:bg-[#B8871F] text-white font-semibold rounded-lg transition-colors disabled:opacity-50 mt-2">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
