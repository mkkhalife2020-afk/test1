// src/pages/PinLoginPage.jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'
import { Btn, Input } from '../components/UI'

export default function PinLoginPage() {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const { pinLogin } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await pinLogin(name, pin)
      toast.success(`Welcome, ${user.name}!`)
      navigate('/checkin')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  const padPIN = (digit) => {
    if (pin.length < 6) setPin(p => p + digit)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#09090f' }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 28, color: '#c9a84c', marginBottom: 4 }}>Security Login</h1>
          <p style={{ color: '#5a5470', fontSize: 14 }}>Fast PIN-based access for security staff</p>
        </div>

        <div style={{ background: '#111118', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 16, padding: 28 }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input label="Your Name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Security Team A" required />

            <div>
              <div style={{ fontSize: 12, color: '#5a5470', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>PIN Code</div>
              {/* PIN display */}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 16 }}>
                {[0,1,2,3,4,5].map(i => (
                  <div key={i} style={{ width: 44, height: 50, background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                    {pin[i] ? '●' : ''}
                  </div>
                ))}
              </div>

              {/* PIN pad */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((d, i) => (
                  <button key={i} type="button"
                    onClick={() => d === '⌫' ? setPin(p => p.slice(0,-1)) : d !== '' ? padPIN(String(d)) : null}
                    style={{ padding: '14px', background: d === '⌫' ? 'rgba(248,113,113,0.1)' : '#22222e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: d === '⌫' ? '#f87171' : '#f0ecff', fontSize: 18, fontWeight: 500, cursor: d === '' ? 'default' : 'pointer', fontFamily: 'inherit', visibility: d === '' ? 'hidden' : 'visible' }}>
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <Btn type="submit" disabled={loading || !name || pin.length < 4} style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: 4 }}>
              {loading ? 'Verifying...' : 'Sign In'}
            </Btn>
          </form>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: '#5a5470' }}>
            <Link to="/login" style={{ color: '#c9a84c', textDecoration: 'none' }}>← Admin login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
