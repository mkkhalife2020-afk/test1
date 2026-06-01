// src/pages/EventSettingsPage.jsx
import { useState, useEffect } from 'react'
import { getEvents, updateEvent } from '../utils/api'
import toast from 'react-hot-toast'
import { Btn, Card, Input, Textarea, SectionHeader, Spinner } from '../components/UI'

const PLACEHOLDERS = ['{{name}}','{{id}}','{{email}}','{{table}}','{{eventName}}','{{date}}','{{time}}','{{venue}}']

export default function EventSettingsPage() {
  const [events, setEvents] = useState([])
  const [activeId, setActiveId] = useState('')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const { data } = await getEvents()
      setEvents(data)
      if (data.length > 0) { setActiveId(data[0].id); setForm(data[0]) }
    } finally { setLoading(false) }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateEvent(activeId, form)
      toast.success('Event settings saved!')
    } catch (e) { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const setF = (k, v) => setForm(p => ({ ...p, [k]: v }))

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><Spinner size={36} /></div>
  if (!form) return <div style={{ textAlign: 'center', padding: 60, color: '#5a5470' }}>No events found. <a href="/events" style={{ color: '#c9a84c' }}>Create one first.</a></div>

  return (
    <div style={{ maxWidth: 700 }}>
      <SectionHeader title="⚙️ Event Settings">
        {events.length > 1 && (
          <select value={activeId} onChange={e => { setActiveId(e.target.value); setForm(events.find(ev => ev.id === e.target.value)) }}
            style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '8px 12px', borderRadius: 8, fontSize: 14 }}>
            {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
          </select>
        )}
      </SectionHeader>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 18, fontSize: 15 }}>📅 Event Details</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Event Name" value={form.name} onChange={e => setF('name', e.target.value)} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Date" type="date" value={form.date} onChange={e => setF('date', e.target.value)} />
            <Input label="Time" type="time" value={form.time} onChange={e => setF('time', e.target.value)} />
          </div>
          <Input label="Venue" value={form.venue} onChange={e => setF('venue', e.target.value)} />
          <Textarea label="Description" rows={3} value={form.description} onChange={e => setF('description', e.target.value)} />
        </div>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 15 }}>📧 Email Configuration</div>
        <p style={{ fontSize: 13, color: '#9e98b8', marginBottom: 16, lineHeight: 1.6 }}>
          Customize the invitation email template. Each guest receives a personalized version with their data filled in automatically.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {PLACEHOLDERS.map(p => (
            <span key={p} style={{ background: '#22222e', border: '1px solid rgba(201,168,76,0.2)', color: '#c9a84c', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontFamily: 'monospace', cursor: 'pointer' }}
              onClick={() => { const el = document.getElementById('emailTemplate'); if (el) { const pos = el.selectionStart; setF('email_template', form.email_template.slice(0, pos) + p + form.email_template.slice(pos)) } }}>
              {p}
            </span>
          ))}
        </div>
        <p style={{ fontSize: 11, color: '#5a5470', marginBottom: 14 }}>💡 Click a placeholder to insert it at cursor position</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Email Subject" value={form.email_subject || ''} onChange={e => setF('email_subject', e.target.value)} placeholder="Your Invitation to {{eventName}}" />
          <div>
            <div style={{ fontSize: 12, color: '#5a5470', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 6 }}>Email Body Template</div>
            <textarea id="emailTemplate" rows={14} value={form.email_template || ''} onChange={e => setF('email_template', e.target.value)}
              style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '12px 14px', borderRadius: 8, fontSize: 13, width: '100%', outline: 'none', fontFamily: 'monospace', resize: 'vertical', lineHeight: 1.7 }}
              onFocus={e => e.target.style.borderColor = '#c9a84c'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'} />
          </div>
        </div>
      </Card>

      {/* Preview */}
      <Card style={{ marginBottom: 16, background: '#0d0d14' }}>
        <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 15 }}>👁 Preview (with sample data)</div>
        <div style={{ background: '#18181f', borderRadius: 8, padding: 16, fontSize: 13, whiteSpace: 'pre-wrap', color: '#9e98b8', lineHeight: 1.8, fontFamily: 'monospace', maxHeight: 260, overflowY: 'auto' }}>
          {(form.email_template || '')
            .replaceAll('{{name}}', 'Sarah Johnson')
            .replaceAll('{{id}}', 'A1B2C3D4')
            .replaceAll('{{email}}', 'sarah@example.com')
            .replaceAll('{{table}}', 'A1')
            .replaceAll('{{eventName}}', form.name)
            .replaceAll('{{date}}', form.date)
            .replaceAll('{{time}}', form.time)
            .replaceAll('{{venue}}', form.venue)}
        </div>
      </Card>

      <Btn onClick={handleSave} disabled={saving} size="lg" style={{ justifyContent: 'center' }}>
        {saving ? 'Saving...' : '💾 Save Settings'}
      </Btn>
    </div>
  )
}
