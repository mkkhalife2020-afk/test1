// src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import LoginPage from './pages/LoginPage'
import PinLoginPage from './pages/PinLoginPage'
import AdminLayout from './components/AdminLayout'
import Dashboard from './pages/Dashboard'
import GuestsPage from './pages/GuestsPage'
import EventSettingsPage from './pages/EventSettingsPage'
import StaffPage from './pages/StaffPage'
import CheckInPage from './pages/CheckInPage'
import EventsPage from './pages/EventsPage'

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/checkin" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/dashboard' : '/checkin'} /> : <LoginPage />} />
      <Route path="/pin" element={user ? <Navigate to="/checkin" /> : <PinLoginPage />} />

      <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to={user?.role === 'admin' ? '/dashboard' : '/checkin'} replace />} />
        <Route path="dashboard" element={<ProtectedRoute roles={['admin']}><Dashboard /></ProtectedRoute>} />
        <Route path="events" element={<ProtectedRoute roles={['admin']}><EventsPage /></ProtectedRoute>} />
        <Route path="guests" element={<ProtectedRoute roles={['admin', 'employee']}><GuestsPage /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute roles={['admin']}><EventSettingsPage /></ProtectedRoute>} />
        <Route path="staff" element={<ProtectedRoute roles={['admin']}><StaffPage /></ProtectedRoute>} />
        <Route path="checkin" element={<ProtectedRoute><CheckInPage /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
