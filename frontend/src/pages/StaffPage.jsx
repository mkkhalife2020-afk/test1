// src/pages/StaffPage.jsx
import { useState, useEffect } from 'react'
import { getStaff, createStaff, updateStaff, deleteStaff, getEvents } from '../utils/api'
import toast from 'react-hot-toast'
import { Btn, Card, Badge, Modal, Input, Select, SectionHeader, Table, Td, Spinner } from '../components/UI'

const ROLE_COLORS = { admin: 'gold', employee: 'blue', security: 'green' }

export default function StaffPage() {
  const [staff, setStaff] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [showEdit, setShowEdit] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'security', pin: '', event_id: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const [{ data: s }, { data: e }] = await Promise.all([getStaff(), getEvents()])
      setStaff(s)
      setEvents(e)
      if (e.length > 0 && !form.event_id) setForm(p => ({ ...p, event_id: e[0].id }))
    } finally { setLoading(false) }
  }

  const handleAdd = async () => {
    if (!form.name || !form.email || !form.password || !form.pin) { toast.error('All fields required'); return }
    if (form.pin.length < 4) { toast.error('PIN must be at least 4 digits'); return }
    setSaving(true)
    try {
      await createStaff(form)
      toast.success('Staff member added')
      setShowAdd(false)
      setForm({ name: '', email: '', password: '', role: 'security', pin: '', event_id: events[0]?.id || '' })
      load()
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    finally { setSaving(false) }
  }

  const handleEdit = async () => {
    setSaving(true)
    try {
      await updateStaff(showEdit.id, form)
      toast.success('Updated')
      setShowEdit(null)
      load()
    } catch (e) { toast.error('Failed') }
    finally { setSaving(false) }
  }

  const handleToggleActive = async (s) => {
    await updateStaff(s.id, { active: s.active ? 0 : 1 })
    toast.success(s.active ? 'Staff deactivated' : 'Staff activated')
    load()
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Remove ${name}?`)) return
    await deleteStaff(id)
    toast.success('Removed')
    load()
  }

  const openEdit = (s) => {
    setForm({ name: s.name, email: s.email, password: '', role: s.role, pin: s.pin, event_id: s.event_id || events[0]?.id || '' })
    setShowEdit(s)
  }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><Spinner size={36} /></div>

  return (
    <div>
      <SectionHeader title="👔 Staff Accounts">
        <Btn size="sm" onClick={() => setShowAdd(true)}>+ Add Staff</Btn>
      </SectionHeader>

      <Card style={{ marginBottom: 16, background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.2)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {[['Admin', 'Full access to all features', '#c9a84c'], ['Employee', 'Guests & check-in access', '#60a5fa'], ['Security', 'Check-in portal only (PIN login)', '#34d399']].map(([role, desc, color]) => (
            <div key={role}>
              <div style={{ fontWeight: 600, color, marginBottom: 4 }}>{role}</div>
              <div style={{ fontSize: 12, color: '#9e98b8' }}>{desc}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Table headers={['Name', 'Email', 'Role', 'PIN', 'Event', 'Status', 'Actions']}>
          {staff.map(s => (
            <tr key={s.id}>
              <Td><div style={{ fontWeight: 500 }}>{s.name}</div></Td>
              <Td style={{ color: '#9e98b8', fontSize: 13 }}>{s.email}</Td>
              <Td><Badge variant={ROLE_COLORS[s.role] || 'gray'}>{s.role}</Badge></Td>
              <Td><span style={{ fontFamily: 'monospace', background: '#22222e', padding: '2px 8px', borderRadius: 4, fontSize: 13, letterSpacing: '.1em' }}>{'•'.repeat(s.pin?.length || 4)}</span></Td>
              <Td style={{ fontSize: 13, color: '#9e98b8' }}>{events.find(e => e.id === s.event_id)?.name || '—'}</Td>
              <Td><Badge variant={s.active ? 'green' : 'red'}>{s.active ? 'Active' : 'Inactive'}</Badge></Td>
              <Td>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button onClick={() => openEdit(s)} style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleToggleActive(s)} style={{ background: s.active ? 'rgba(248,113,113,0.1)' : 'rgba(52,211,153,0.1)', border: `1px solid ${s.active ? 'rgba(248,113,113,0.3)' : 'rgba(52,211,153,0.3)'}`, color: s.active ? '#f87171' : '#34d399', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>
                    {s.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => handleDelete(s.id, s.name)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>✕</button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      {/* Add Modal */}
      {showAdd && (
        <Modal title="Add Staff Member" onClose={() => setShowAdd(false)}>
          <StaffForm form={form} setForm={setForm} events={events} onSubmit={handleAdd} saving={saving} submitLabel="Add Staff Member" />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal title={`Edit — ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <StaffForm form={form} setForm={setForm} events={events} onSubmit={handleEdit} saving={saving} submitLabel="Save Changes" isEdit />
        </Modal>
      )}
    </div>
  )
}

function StaffForm({ form, setForm, events, onSubmit, saving, submitLabel, isEdit }) {
  const setF = (k, v) => setForm(p => ({ ...p, [k]: v }))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Input label="Full Name" value={form.name} onChange={e => setF('name', e.target.value)} autoFocus />
      <Input label="Email" type="email" value={form.email} onChange={e => setF('email', e.target.value)} />
      <Input label={isEdit ? 'New Password (leave blank to keep)' : 'Password'} type="password" value={form.password} onChange={e => setF('password', e.target.value)} />
      <Select label="Role" value={form.role} onChange={e => setF('role', e.target.value)}>
        <option value="security">Security</option>
        <option value="employee">Employee</option>
        <option value="admin">Admin</option>
      </Select>
      <Input label="PIN (4-6 digits)" type="password" maxLength={6} value={form.pin} onChange={e => setF('pin', e.target.value)} placeholder="e.g. 1234" />
      {events.length > 0 && (
        <Select label="Assigned Event" value={form.event_id} onChange={e => setF('event_id', e.target.value)}>
          {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
        </Select>
      )}
      <div style={{ fontSize: 12, color: '#5a5470', padding: '10px 14px', background: '#18181f', borderRadius: 8 }}>
        <strong style={{ color: '#c9a84c' }}>Security role:</strong> Can only access the Check-in Portal and must use PIN login at <code style={{ color: '#60a5fa' }}>/pin</code>
      </div>
      <Btn onClick={onSubmit} disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
        {saving ? 'Saving...' : submitLabel}
      </Btn>
    </div>
  )
}
