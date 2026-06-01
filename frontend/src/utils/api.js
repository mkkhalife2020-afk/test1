// src/utils/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('ef_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ef_token')
      localStorage.removeItem('ef_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password })
export const pinLogin = (name, pin) => api.post('/auth/pin-login', { name, pin })
export const getMe = () => api.get('/auth/me')
export const getStaff = () => api.get('/auth/staff')
export const createStaff = data => api.post('/auth/staff', data)
export const updateStaff = (id, data) => api.patch(`/auth/staff/${id}`, data)
export const deleteStaff = id => api.delete(`/auth/staff/${id}`)

// Events
export const getEvents = () => api.get('/events')
export const getEvent = id => api.get(`/events/${id}`)
export const createEvent = data => api.post('/events', data)
export const updateEvent = (id, data) => api.put(`/events/${id}`, data)
export const deleteEvent = id => api.delete(`/events/${id}`)
export const exportReport = id => api.get(`/events/${id}/export`, { responseType: 'blob' })

// Guests
export const getGuests = params => api.get('/guests', { params })
export const getGuest = id => api.get(`/guests/${id}`)
export const createGuest = data => api.post('/guests', data)
export const updateGuest = (id, data) => api.put(`/guests/${id}`, data)
export const deleteGuest = id => api.delete(`/guests/${id}`)
export const importGuests = (formData) => api.post('/guests/import', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
})
export const downloadTemplate = () => api.get('/guests/template/download', { responseType: 'blob' })
export const getGuestQR = id => `/api/guests/${id}/qr`
export const sendInvitation = id => api.post(`/guests/${id}/send-invitation`)
export const sendAllInvitations = (event_id, only_unsent = true) =>
  api.post('/guests/send-all-invitations', { event_id, only_unsent })
export const getInviteStatus = event_id => api.get(`/guests/send-status/${event_id}`)

// Check-in
export const checkIn = data => api.post('/checkin', data)
export const undoCheckIn = guest_id => api.post('/checkin/undo', { guest_id })
export const getCheckinLog = params => api.get('/checkin/log', { params })
export const getCheckinStats = event_id => api.get(`/checkin/stats/${event_id}`)
export const lookupGuest = guest_id => api.get(`/checkin/lookup/${guest_id}`)

// Utils
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
