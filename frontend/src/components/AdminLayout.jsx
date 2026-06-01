// src/components/AdminLayout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const ADMIN_NAV = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/events', icon: '🎪', label: 'Events' },
  { to: '/guests', icon: '👥', label: 'Guests' },
  { to: '/settings', icon: '⚙️', label: 'Event Settings' },
  { to: '/staff', icon: '👔', label: 'Staff' },
  { to: '/checkin', icon: '📱', label: 'Check-in' },
]

const SECURITY_NAV = [
  { to: '/checkin', icon: '📱', label: 'Check-in Portal' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const nav = user?.role === 'admin' ? ADMIN_NAV : user?.role === 'employee' ? [...ADMIN_NAV.slice(2, 3), ADMIN_NAV[5]] : SECURITY_NAV

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: 230, minHeight: '100vh', background: '#0d0d14',
        borderRight: '1px solid rgba(201,168,76,0.12)',
        display: 'flex', flexDirection: 'column', position: 'fixed', left: 0, top: 0, zIndex: 100,
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(201,168,76,0.1)' }}>
          <div style={{ fontFamily: 'Playfair Display, serif', fontSize: 22, fontWeight: 700, color: '#c9a84c', letterSpacing: '.02em' }}>
            🎫 EventFlow
          </div>
          <div style={{ fontSize: 11, color: '#5a5470', marginTop: 2 }}>Event Management Platform</div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0' }}>
          {nav.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '11px 20px', textDecoration: 'none',
              fontSize: 14, fontWeight: 500,
              color: isActive ? '#c9a84c' : '#9e98b8',
              background: isActive ? 'rgba(201,168,76,0.08)' : 'transparent',
              borderLeft: `3px solid ${isActive ? '#c9a84c' : 'transparent'}`,
              transition: 'all .15s',
            })}>
              <span style={{ fontSize: 18, width: 20, textAlign: 'center' }}>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#f0ecff', marginBottom: 2 }}>{user?.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <span style={{
              fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
              padding: '2px 8px', borderRadius: 20,
              background: user?.role === 'admin' ? 'rgba(201,168,76,0.15)' : 'rgba(52,211,153,0.15)',
              color: user?.role === 'admin' ? '#c9a84c' : '#34d399',
            }}>{user?.role}</span>
            <button onClick={handleLogout} style={{
              background: 'transparent', border: '1px solid rgba(255,255,255,0.08)',
              color: '#9e98b8', borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer',
            }}>Sign out</button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: 230, flex: 1, padding: '28px 32px', maxWidth: 'calc(100vw - 230px)' }}>
        <Outlet />
      </main>
    </div>
  )
}
