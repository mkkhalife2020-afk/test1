// src/pages/LoginPage.jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'
import { Btn, Input, Spinner } from '../components/UI'

export default function LoginPage() {
  const [email, setEmail] = useState('admin@eventflow.com')
  const [password, setPassword] = useState('admin123')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Welcome back, ${user.name}!`)
      navigate(user.role === 'admin' ? '/dashboard' : '/checkin')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#09090f' }}>
      {/* Background decoration */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', width: 600, height: 600, background: 'radial-gradient(circle, rgba(201,168,76,0.06) 0%, transparent 70%)', top: '10%', left: '20%', borderRadius: '50%' }} />
      </div>

      <div style={{ width: '100%', maxWidth: 420, padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎫</div>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 32, fontWeight: 700, color: '#c9a84c', marginBottom: 6 }}>EventFlow</h1>
          <p style={{ color: '#5a5470', fontSize: 14 }}>Admin & Staff Portal</p>
        </div>

        <div style={{ background: '#111118', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 16, padding: 32, boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 24 }}>Sign In</h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input label="Email address" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
            <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            <Btn type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 8, padding: '12px' }}>
              {loading ? <><Spinner size={16} color="#09090f" /> Signing in...</> : 'Sign In'}
            </Btn>
          </form>

          <div style={{ marginTop: 20, padding: '14px', background: 'rgba(201,168,76,0.06)', borderRadius: 8, fontSize: 13 }}>
            <div style={{ color: '#c9a84c', fontWeight: 500, marginBottom: 4 }}>Demo credentials:</div>
            <div style={{ color: '#9e98b8' }}>Admin: admin@eventflow.com / admin123</div>
            <div style={{ color: '#9e98b8' }}>Security: security@eventflow.com / security123</div>
          </div>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#5a5470' }}>
            Security staff?{' '}
            <Link to="/pin" style={{ color: '#c9a84c', textDecoration: 'none', fontWeight: 500 }}>Use PIN login →</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
