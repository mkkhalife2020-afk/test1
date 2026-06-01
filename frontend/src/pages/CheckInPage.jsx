// src/pages/CheckInPage.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { checkIn, undoCheckIn, getCheckinStats, getCheckinLog, getEvents, lookupGuest } from '../utils/api'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'
import { Card, Badge, StatCard, Spinner, SectionHeader } from '../components/UI'

export default function CheckInPage() {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [activeEventId, setActiveEventId] = useState('')
  const [stats, setStats] = useState(null)
  const [log, setLog] = useState([])
  const [mode, setMode] = useState('scan') // 'scan' | 'manual'
  const [manualId, setManualId] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [scanResult, setScanResult] = useState(null) // { status, guest, message }
  const [companions, setCompanions] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [lastCheckin, setLastCheckin] = useState(null)

  const videoRef = useRef()
  const canvasRef = useRef()
  const scanLoop = useRef()
  const streamRef = useRef()
  const statsInterval = useRef()

  useEffect(() => {
    loadEvents()
    return () => { stopCamera(); clearInterval(statsInterval.current) }
  }, [])

  useEffect(() => {
    if (activeEventId) {
      loadStats()
      loadLog()
      statsInterval.current = setInterval(() => { loadStats(); loadLog() }, 8000)
      return () => clearInterval(statsInterval.current)
    }
  }, [activeEventId])

  const loadEvents = async () => {
    const { data } = await getEvents()
    setEvents(data)
    if (data.length > 0) setActiveEventId(data[0].id)
  }

  const loadStats = async () => {
    if (!activeEventId) return
    const { data } = await getCheckinStats(activeEventId)
    setStats(data)
  }

  const loadLog = async () => {
    if (!activeEventId) return
    const { data } = await getCheckinLog({ event_id: activeEventId, limit: 15 })
    setLog(data)
  }

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(scanLoop.current)
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    setCameraActive(false)
  }, [])

  const startCamera = async () => {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
      setCameraActive(true)
      requestAnimationFrame(scanFrame)
    } catch (e) {
      setCameraError('Camera access denied. Use manual ID entry below.')
      setCameraActive(false)
    }
  }

  const scanFrame = () => {
    const v = videoRef.current; const c = canvasRef.current
    if (!v || !c || v.readyState < 2) { scanLoop.current = requestAnimationFrame(scanFrame); return }
    c.width = v.videoWidth; c.height = v.videoHeight
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(v, 0, 0)
    try {
      const imgData = ctx.getImageData(0, 0, c.width, c.height)
      // jsQR is loaded as a global
      if (typeof jsQR !== 'undefined') {
        const code = jsQR(imgData.data, imgData.width, imgData.height)
        if (code?.data) { stopCamera(); processId(code.data.trim().toUpperCase()); return }
      }
    } catch (e) {}
    scanLoop.current = requestAnimationFrame(scanFrame)
  }

  const processId = async (id) => {
    if (!id || processing) return
    setProcessing(true)
    setScanResult(null)
    try {
      const { data } = await lookupGuest(id)
      setScanResult({ type: 'lookup', guest: data, status: data.status })
      setCompanions(0)
    } catch (e) {
      if (e.response?.status === 404) {
        setScanResult({ type: 'not_found', status: 'not_found', message: `Guest "${id}" not found` })
      } else {
        setScanResult({ type: 'error', status: 'error', message: 'Lookup failed' })
      }
    } finally { setProcessing(false) }
  }

  const confirmCheckIn = async () => {
    if (!scanResult?.guest) return
    setProcessing(true)
    try {
      const { data } = await checkIn({ guest_id: scanResult.guest.id, companions, event_id: activeEventId })
      if (data.success) {
        toast.success(`✅ ${data.guest.name} checked in!`)
        setLastCheckin({ ...data.guest, companions, total: 1 + companions, timestamp: new Date() })
        setScanResult(null); setManualId(''); setCompanions(0)
        loadStats(); loadLog()
      } else {
        setScanResult({ type: 'lookup', guest: { ...scanResult.guest, checked_in: true }, status: 'checked_in' })
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Check-in failed')
    } finally { setProcessing(false) }
  }

  const handleUndo = async (guestId) => {
    try {
      await undoCheckIn(guestId)
      toast.success('Check-in undone')
      loadStats(); loadLog(); setLastCheckin(null)
    } catch (e) { toast.error('Undo failed') }
  }

  const handleManualSearch = () => { if (manualId.trim()) processId(manualId.trim().toUpperCase()) }

  return (
    <div>
      <SectionHeader title="📱 Check-in Portal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {events.length > 1 && (
            <select value={activeEventId} onChange={e => setActiveEventId(e.target.value)}
              style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '7px 12px', borderRadius: 8, fontSize: 13 }}>
              {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </select>
          )}
          <Badge variant={user?.role === 'admin' ? 'gold' : 'green'}>{user?.name}</Badge>
        </div>
      </SectionHeader>

      {/* Live stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        <StatCard label="Total Guests" value={stats?.total ?? '—'} color="#c9a84c" />
        <StatCard label="Checked In" value={stats?.checked ?? '—'} color="#34d399" sub={stats ? `${stats.percent}%` : ''} />
        <StatCard label="Pending" value={stats?.pending ?? '—'} color="#9e98b8" />
        <StatCard label="Total Attendees" value={stats?.totalAttendees ?? '—'} color="#60a5fa" sub={stats ? `+${stats.companions} companions` : ''} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Scanner panel */}
        <Card>
          {/* Mode tabs */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
            {[['scan', '📷 Scan QR'], ['manual', '⌨️ Manual ID']].map(([m, l]) => (
              <button key={m} onClick={() => { setMode(m); setScanResult(null); if (m === 'scan') stopCamera() }}
                style={{ flex: 1, padding: '9px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', background: mode === m ? '#22222e' : 'transparent', border: mode === m ? '1px solid rgba(201,168,76,0.4)' : '1px solid rgba(255,255,255,0.06)', color: mode === m ? '#c9a84c' : '#9e98b8' }}>
                {l}
              </button>
            ))}
          </div>

          {/* Camera mode */}
          {mode === 'scan' && (
            <div>
              {!cameraActive && !scanResult && (
                <div onClick={startCamera}
                  style={{ border: '2px dashed rgba(201,168,76,0.3)', borderRadius: 12, background: 'rgba(201,168,76,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, padding: 40, textAlign: 'center', cursor: 'pointer', minHeight: 220 }}>
                  <div style={{ fontSize: 52 }}>📷</div>
                  <div style={{ fontWeight: 500, fontSize: 16 }}>Tap to activate camera</div>
                  <div style={{ fontSize: 13, color: '#5a5470' }}>Point at the guest's QR code</div>
                </div>
              )}
              {cameraError && (
                <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 8, padding: 14, fontSize: 13, color: '#f87171', marginBottom: 12 }}>
                  ⚠️ {cameraError}
                </div>
              )}
              {cameraActive && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
                    <video ref={videoRef} style={{ width: '100%', borderRadius: 10, maxHeight: 280, objectFit: 'cover' }} playsInline muted />
                    {/* Scanner overlay */}
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                      <div style={{ width: 180, height: 180, border: '3px solid #c9a84c', borderRadius: 12, boxShadow: '0 0 0 9999px rgba(0,0,0,0.4)' }} />
                    </div>
                  </div>
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div style={{ marginTop: 10, fontSize: 13, color: '#c9a84c', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <span style={{ display: 'inline-block', width: 8, height: 8, background: '#c9a84c', borderRadius: '50%', animation: 'pulse 1s infinite' }} />
                    Scanning for QR code...
                  </div>
                  <button onClick={stopCamera} style={{ marginTop: 10, background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 8, padding: '7px 16px', cursor: 'pointer', fontSize: 13 }}>
                    Stop Camera
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Manual mode */}
          {mode === 'manual' && (
            <div>
              <div style={{ fontSize: 12, color: '#5a5470', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>Enter Guest ID</div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input value={manualId} onChange={e => setManualId(e.target.value.toUpperCase())}
                  onKeyDown={e => e.key === 'Enter' && handleManualSearch()}
                  placeholder="e.g. A1B2C3D4" autoFocus
                  style={{ flex: 1, background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '10px 14px', borderRadius: 8, fontSize: 15, outline: 'none', fontFamily: 'monospace', letterSpacing: '.1em' }}
                  onFocus={e => e.target.style.borderColor = '#c9a84c'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'} />
                <button onClick={handleManualSearch} disabled={!manualId.trim() || processing}
                  style={{ background: '#c9a84c', border: 'none', color: '#09090f', borderRadius: 8, padding: '10px 18px', cursor: 'pointer', fontWeight: 600, fontSize: 14, opacity: !manualId.trim() ? 0.5 : 1 }}>
                  {processing ? '...' : 'Search'}
                </button>
              </div>
            </div>
          )}

          {/* Scan result */}
          {scanResult && (
            <ScanResult
              result={scanResult}
              companions={companions}
              setCompanions={setCompanions}
              onConfirm={confirmCheckIn}
              onClear={() => { setScanResult(null); setManualId(''); setCompanions(0) }}
              processing={processing}
            />
          )}

          {/* Last check-in */}
          {lastCheckin && !scanResult && (
            <div style={{ marginTop: 14, padding: '12px 14px', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ color: '#34d399', fontWeight: 600, marginBottom: 2 }}>✅ Last check-in</div>
                  <div style={{ fontWeight: 500 }}>{lastCheckin.name}</div>
                  <div style={{ color: '#9e98b8', fontSize: 12 }}>{lastCheckin.total} person{lastCheckin.total !== 1 ? 's' : ''} · {lastCheckin.timestamp?.toLocaleTimeString()}</div>
                </div>
                <button onClick={() => handleUndo(lastCheckin.id)}
                  style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer' }}>
                  Undo
                </button>
              </div>
            </div>
          )}
        </Card>

        {/* Recent log */}
        <Card>
          <div style={{ fontWeight: 600, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>🕐 Recent Check-ins</span>
            <span style={{ fontSize: 12, color: '#5a5470' }}>Auto-refreshes</span>
          </div>

          {/* Progress bar */}
          {stats && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#9e98b8', marginBottom: 6 }}>
                <span>{stats.checked} / {stats.total} checked in</span>
                <span>{stats.percent}%</span>
              </div>
              <div style={{ height: 4, background: '#22222e', borderRadius: 2 }}>
                <div style={{ height: '100%', width: `${stats.percent}%`, background: '#34d399', borderRadius: 2, transition: 'width .4s ease' }} />
              </div>
            </div>
          )}

          <div style={{ maxHeight: 500, overflowY: 'auto' }}>
            {log.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#5a5470', padding: '40px 0', fontSize: 14 }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🚪</div>
                No check-ins yet
              </div>
            ) : log.map(l => (
              <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{l.guest_name}</div>
                  <div style={{ fontSize: 11, color: '#5a5470', marginTop: 2 }}>
                    {l.staff_name} · {l.table_no ? `Table ${l.table_no}` : 'No table'} · {new Date(l.timestamp).toLocaleTimeString()}
                  </div>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <Badge variant={l.action === 'undo' ? 'red' : 'green'}>
                    {l.action === 'undo' ? 'Undone' : `+${1 + (l.companions || 0)}`}
                  </Badge>
                  {l.notes && <span style={{ fontSize: 11, color: '#f59e0b' }}>📌</span>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.3} }
        @keyframes slideUp { from{transform:translateY(12px);opacity:0} to{transform:none;opacity:1} }
      `}</style>
    </div>
  )
}

function ScanResult({ result, companions, setCompanions, onConfirm, onClear, processing }) {
  const { status, guest, message } = result

  const bg = status === 'pending' ? 'rgba(52,211,153,0.06)' : status === 'checked_in' ? 'rgba(251,191,36,0.06)' : 'rgba(248,113,113,0.06)'
  const border = status === 'pending' ? 'rgba(52,211,153,0.3)' : status === 'checked_in' ? 'rgba(251,191,36,0.3)' : 'rgba(248,113,113,0.3)'
  const icon = status === 'pending' ? '✅' : status === 'checked_in' ? '⚠️' : '❌'

  return (
    <div style={{ marginTop: 14, background: bg, border: `2px solid ${border}`, borderRadius: 12, padding: 18, animation: 'slideUp .2s ease' }}>
      <div style={{ textAlign: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 36, marginBottom: 6 }}>{icon}</div>
        {status === 'not_found' || status === 'error' ? (
          <div>
            <div style={{ fontWeight: 600, color: '#f87171', fontSize: 16 }}>Not Found</div>
            <div style={{ fontSize: 13, color: '#9e98b8', marginTop: 4 }}>{message}</div>
          </div>
        ) : (
          <div>
            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 2 }}>{guest.name}</div>
            <div style={{ fontSize: 13, color: '#9e98b8' }}>{guest.id} {guest.table_no ? `· Table ${guest.table_no}` : ''}</div>
            {guest.notes && <div style={{ fontSize: 12, color: '#fbbf24', marginTop: 4 }}>📌 {guest.notes}</div>}
            {status === 'checked_in' && (
              <div style={{ marginTop: 8, fontSize: 13, color: '#fbbf24' }}>
                Already checked in at {guest.checked_in_at ? new Date(guest.checked_in_at).toLocaleTimeString() : '—'}
                <br /><span style={{ color: '#9e98b8' }}>by {guest.checked_in_by_name || 'staff'}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {status === 'pending' && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: '#5a5470', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8, textAlign: 'center' }}>
            Additional Companions
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <button onClick={() => setCompanions(c => Math.max(0, c - 1))}
              style={{ width: 40, height: 40, borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: '#22222e', color: '#f0ecff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1 }}>{companions}</div>
              <div style={{ fontSize: 11, color: '#5a5470' }}>companions</div>
            </div>
            <button onClick={() => setCompanions(c => c + 1)}
              style={{ width: 40, height: 40, borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: '#22222e', color: '#f0ecff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
          </div>
          <div style={{ textAlign: 'center', fontSize: 13, color: '#9e98b8', marginTop: 8 }}>
            Total: <strong style={{ color: '#f0ecff' }}>{1 + companions} person{(1 + companions) !== 1 ? 's' : ''}</strong>
          </div>
          <button onClick={onConfirm} disabled={processing}
            style={{ width: '100%', marginTop: 14, background: '#34d399', border: 'none', color: '#09090f', borderRadius: 10, padding: '12px', cursor: 'pointer', fontWeight: 700, fontSize: 15, fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {processing ? <Spinner size={18} color="#09090f" /> : null}
            Confirm Check-in
          </button>
        </div>
      )}

      <button onClick={onClear} style={{ width: '100%', background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 8, padding: '8px', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
        Clear / Scan Next
      </button>
    </div>
  )
}
