// src/pages/EventsPage.jsx
import { useState, useEffect } from 'react'
import { getEvents, createEvent, deleteEvent, exportReport, downloadBlob } from '../utils/api'
import toast from 'react-hot-toast'
import { Btn, Card, Badge, Modal, Input, Textarea, SectionHeader, StatCard, Spinner, EmptyState } from '../components/UI'

const DEFAULT_TEMPLATE = `Dear {{name}},

You are cordially invited to {{eventName}}.

📅 Date: {{date}}
🕖 Time: {{time}}
📍 Venue: {{venue}}
🪑 Table: {{table}}
🆔 Guest ID: {{id}}

Please present the attached QR code at the entrance for check-in.

We look forward to welcoming you.

Best regards,
The Organizing Committee`

export default function EventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', date: '', time: '19:00', venue: '', description: '', email_template: DEFAULT_TEMPLATE, email_subject: 'Your Invitation to {{eventName}}' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const { data } = await getEvents()
      setEvents(data)
    } finally { setLoading(false) }
  }

  const handleCreate = async () => {
    if (!form.name || !form.date || !form.time || !form.venue) { toast.error('All fields required'); return }
    setSaving(true)
    try {
      await createEvent(form)
      toast.success('Event created!')
      setShowCreate(false)
      setForm({ name: '', date: '', time: '19:00', venue: '', description: '', email_template: DEFAULT_TEMPLATE, email_subject: 'Your Invitation to {{eventName}}' })
      load()
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}" and all its data?`)) return
    try { await deleteEvent(id); toast.success('Deleted'); load() }
    catch { toast.error('Failed to delete') }
  }

  const handleExport = async (id, name) => {
    try {
      const { data } = await exportReport(id)
      downloadBlob(data, `${name.replace(/\s+/g,'_')}_report.xlsx`)
      toast.success('Report downloaded')
    } catch { toast.error('Export failed') }
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><Spinner size={36} /></div>

  return (
    <div>
      <SectionHeader title="🎪 Events">
        <Btn onClick={() => setShowCreate(true)}>+ Create Event</Btn>
      </SectionHeader>

      {events.length === 0 ? (
        <EmptyState icon="🎪" title="No events yet" subtitle="Create your first event to get started" action={<Btn onClick={() => setShowCreate(true)}>Create Event</Btn>} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {events.map(ev => (
            <Card key={ev.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <h3 style={{ fontSize: 18, fontWeight: 600 }}>{ev.name}</h3>
                    <Badge variant="gold">Active</Badge>
                  </div>
                  <div style={{ display: 'flex', gap: 20, fontSize: 13, color: '#9e98b8', flexWrap: 'wrap' }}>
                    <span>📅 {ev.date}</span>
                    <span>🕖 {ev.time}</span>
                    <span>📍 {ev.venue}</span>
                  </div>
                  {ev.description && <p style={{ fontSize: 13, color: '#5a5470', marginTop: 6 }}>{ev.description}</p>}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Btn variant="ghost" size="sm" onClick={() => handleExport(ev.id, ev.name)}>📥 Export</Btn>
                  <Btn variant="danger" size="sm" onClick={() => handleDelete(ev.id, ev.name)}>Delete</Btn>
                </div>
              </div>

              {/* Event stats */}
              {ev.stats && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 16 }}>
                  {[
                    { label: 'Total Guests', val: ev.stats.total, color: '#c9a84c' },
                    { label: 'Checked In', val: ev.stats.checked, color: '#34d399' },
                    { label: 'Pending', val: ev.stats.pending, color: '#9e98b8' },
                    { label: 'Invitations Sent', val: ev.stats.invited, color: '#60a5fa' },
                  ].map(({ label, val, color }) => (
                    <div key={label} style={{ background: '#18181f', borderRadius: 10, padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, color: '#5a5470', textTransform: 'uppercase', letterSpacing: '.05em' }}>{label}</div>
                      <div style={{ fontSize: 24, fontWeight: 700, color, marginTop: 2 }}>{val}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {showCreate && (
        <Modal title="Create New Event" onClose={() => setShowCreate(false)} width={580}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input label="Event Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Annual Gala 2025" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Date" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
              <Input label="Time" type="time" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))} />
            </div>
            <Input label="Venue" value={form.venue} onChange={e => setForm(p => ({ ...p, venue: e.target.value }))} placeholder="Grand Ballroom, Ritz Carlton" />
            <Textarea label="Description (optional)" rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            <Input label="Email Subject" value={form.email_subject} onChange={e => setForm(p => ({ ...p, email_subject: e.target.value }))} />
            <Textarea label="Email Template" rows={8} value={form.email_template} onChange={e => setForm(p => ({ ...p, email_template: e.target.value }))}
              style={{ fontFamily: 'monospace', fontSize: 13 }} />
            <div style={{ fontSize: 12, color: '#5a5470' }}>
              Placeholders: {'{{name}}'} {'{{id}}'} {'{{table}}'} {'{{eventName}}'} {'{{date}}'} {'{{time}}'} {'{{venue}}'}
            </div>
            <Btn onClick={handleCreate} disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? 'Creating...' : 'Create Event'}
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}
