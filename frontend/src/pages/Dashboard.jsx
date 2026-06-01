// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getEvents, getCheckinStats, getCheckinLog } from '../utils/api'
import { StatCard, Card, Badge, Progress, Spinner, SectionHeader } from '../components/UI'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function Dashboard() {
  const [events, setEvents] = useState([])
  const [stats, setStats] = useState(null)
  const [log, setLog] = useState([])
  const [activeEvent, setActiveEvent] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      const { data: evs } = await getEvents()
      setEvents(evs)
      if (evs.length > 0) {
        const ev = evs[0]
        setActiveEvent(ev)
        const [{ data: st }, { data: lg }] = await Promise.all([
          getCheckinStats(ev.id),
          getCheckinLog({ event_id: ev.id, limit: 10 }),
        ])
        setStats(st)
        setLog(lg)
      }
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><Spinner size={36} /></div>

  return (
    <div>
      <SectionHeader title="📊 Dashboard">
        {activeEvent && <Badge variant="gold">{activeEvent.name}</Badge>}
        <Link to="/guests" style={{ textDecoration: 'none' }}>
          <button style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)', color: '#c9a84c', borderRadius: 8, padding: '8px 16px', fontSize: 13, cursor: 'pointer' }}>
            Manage Guests →
          </button>
        </Link>
      </SectionHeader>

      {!activeEvent ? (
        <Card style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎪</div>
          <div style={{ fontSize: 18, color: '#9e98b8', marginBottom: 16 }}>No events yet</div>
          <Link to="/events"><button style={{ background: '#c9a84c', color: '#09090f', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 600 }}>Create Your First Event</button></Link>
        </Card>
      ) : (
        <>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
            <StatCard label="Total Guests" value={stats?.total ?? 0} color="#c9a84c" />
            <StatCard label="Checked In" value={stats?.checked ?? 0} color="#34d399" sub={`${stats?.percent ?? 0}% of total`} />
            <StatCard label="Pending" value={stats?.pending ?? 0} color="#9e98b8" />
            <StatCard label="Total Attendees" value={stats?.totalAttendees ?? 0} color="#60a5fa" sub={`incl. ${stats?.companions ?? 0} companions`} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            {/* Check-in progress */}
            <Card>
              <div style={{ fontWeight: 600, marginBottom: 16 }}>Check-in Progress</div>
              <Progress value={stats?.checked ?? 0} max={stats?.total || 1} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13, color: '#9e98b8' }}>
                <span>{stats?.checked} checked in</span>
                <span>{stats?.percent ?? 0}%</span>
              </div>

              {/* By staff */}
              {stats?.byStaff?.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <div style={{ fontSize: 12, color: '#5a5470', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 12 }}>By Staff Member</div>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={stats.byStaff} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                      <XAxis dataKey="staff_name" tick={{ fill: '#9e98b8', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#9e98b8', fontSize: 12 }} />
                      <Tooltip contentStyle={{ background: '#18181f', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 8, color: '#f0ecff' }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {stats.byStaff.map((_, i) => <Cell key={i} fill={i % 2 === 0 ? '#c9a84c' : '#60a5fa'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            {/* Event Details */}
            <Card>
              <div style={{ fontWeight: 600, marginBottom: 16 }}>📅 Event Details</div>
              {[['Name', activeEvent.name], ['Date', activeEvent.date], ['Time', activeEvent.time], ['Venue', activeEvent.venue]].map(([l, v]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <span style={{ fontSize: 13, color: '#5a5470' }}>{l}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, maxWidth: '60%', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
              <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                <Link to="/settings" style={{ textDecoration: 'none', flex: 1 }}>
                  <button style={{ width: '100%', background: 'transparent', border: '1px solid rgba(201,168,76,0.3)', color: '#c9a84c', borderRadius: 8, padding: '8px', fontSize: 13, cursor: 'pointer' }}>Edit Event →</button>
                </Link>
                <Link to="/checkin" style={{ textDecoration: 'none', flex: 1 }}>
                  <button style={{ width: '100%', background: '#c9a84c', border: 'none', color: '#09090f', borderRadius: 8, padding: '8px', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>Open Check-in →</button>
                </Link>
              </div>
            </Card>
          </div>

          {/* Recent check-ins */}
          <Card>
            <div style={{ fontWeight: 600, marginBottom: 16 }}>🕐 Recent Check-ins</div>
            {log.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#5a5470', padding: '30px 0' }}>No check-ins yet</div>
            ) : (
              <div>
                {log.map(l => (
                  <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 14 }}>{l.guest_name}</div>
                      <div style={{ fontSize: 12, color: '#5a5470', marginTop: 2 }}>by {l.staff_name} · Table {l.table_no || '—'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <Badge variant={l.action === 'undo' ? 'red' : 'green'}>{l.action === 'undo' ? 'Undone' : `+${1 + (l.companions || 0)}`}</Badge>
                      <div style={{ fontSize: 11, color: '#5a5470', marginTop: 4 }}>{new Date(l.timestamp).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
