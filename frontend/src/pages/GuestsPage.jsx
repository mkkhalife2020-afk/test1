// src/pages/GuestsPage.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import {
  getGuests, getEvents, createGuest, updateGuest, deleteGuest,
  importGuests, downloadTemplate, downloadBlob,
  sendInvitation, sendAllInvitations, getInviteStatus, getGuestQR
} from '../utils/api'
import { Btn, Card, Badge, Modal, Input, Select, Textarea, SectionHeader, Table, Td, Spinner, Progress, EmptyState } from '../components/UI'

export default function GuestsPage() {
  const [guests, setGuests] = useState([])
  const [events, setEvents] = useState([])
  const [activeEventId, setActiveEventId] = useState('')
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const LIMIT = 50

  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showQR, setShowQR] = useState(null)
  const [showEmail, setShowEmail] = useState(null)
  const [showEdit, setShowEdit] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', table_no: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [sendingAll, setSendingAll] = useState(false)
  const [inviteStatus, setInviteStatus] = useState(null)
  const [activeEvent, setActiveEvent] = useState(null)

  const fileInputRef = useRef()
  const inviteInterval = useRef()

  useEffect(() => {
    loadEvents()
    return () => clearInterval(inviteInterval.current)
  }, [])

  useEffect(() => {
    if (activeEventId) { loadGuests(); loadInviteStatus() }
  }, [activeEventId, search, statusFilter, page])

  const loadEvents = async () => {
    const { data } = await getEvents()
    setEvents(data)
    if (data.length > 0) { setActiveEventId(data[0].id); setActiveEvent(data[0]) }
  }

  const loadGuests = async () => {
    setLoading(true)
    try {
      const params = { event_id: activeEventId, page, limit: LIMIT }
      if (search) params.search = search
      if (statusFilter !== 'all') params.status = statusFilter
      const { data } = await getGuests(params)
      setGuests(data.guests)
      setTotal(data.total)
    } finally { setLoading(false) }
  }

  const loadInviteStatus = async () => {
    if (!activeEventId) return
    const { data } = await getInviteStatus(activeEventId)
    setInviteStatus(data)
  }

  const handleAdd = async () => {
    if (!form.name || !form.email) { toast.error('Name and email required'); return }
    setSaving(true)
    try {
      await createGuest({ ...form, event_id: activeEventId })
      toast.success('Guest added')
      setShowAdd(false)
      setForm({ name: '', email: '', phone: '', table_no: '', notes: '' })
      loadGuests(); loadInviteStatus()
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
    finally { setSaving(false) }
  }

  const handleEdit = async () => {
    setSaving(true)
    try {
      await updateGuest(showEdit.id, form)
      toast.success('Guest updated')
      setShowEdit(null)
      loadGuests()
    } catch (e) { toast.error('Failed to update') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Remove ${name}?`)) return
    await deleteGuest(id)
    toast.success('Removed')
    loadGuests(); loadInviteStatus()
  }

  const handleImportFile = async (e) => {
    const file = e.target.files[0]; if (!file) return
    setImportLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('event_id', activeEventId)
      const { data } = await importGuests(fd)
      toast.success(`✅ Imported ${data.imported} guests${data.skipped ? `, ${data.skipped} skipped` : ''}`)
      setShowImport(false)
      loadGuests(); loadInviteStatus()
    } catch (e) { toast.error(e.response?.data?.error || 'Import failed') }
    finally { setImportLoading(false); e.target.value = '' }
  }

  const handleDownloadTemplate = async () => {
    const { data } = await downloadTemplate()
    downloadBlob(data, 'guests_import_template.xlsx')
    toast.success('Template downloaded')
  }

  const handleSendOne = async (guest) => {
    try {
      await sendInvitation(guest.id)
      toast.success(`📧 Sent to ${guest.email}`)
      loadGuests(); loadInviteStatus()
    } catch (e) { toast.error(e.response?.data?.error || 'Email failed — check SMTP settings') }
  }

  const handleSendAll = async () => {
    setSendingAll(true)
    try {
      const { data } = await sendAllInvitations(activeEventId, true)
      toast.success(data.message)
      // Poll status
      inviteInterval.current = setInterval(async () => {
        await loadInviteStatus()
      }, 2000)
      setTimeout(() => { clearInterval(inviteInterval.current); setSendingAll(false) }, 30000)
    } catch (e) { toast.error('Failed to start sending'); setSendingAll(false) }
  }

  const openEdit = (g) => {
    setForm({ name: g.name, email: g.email, phone: g.phone || '', table_no: g.table_no || '', notes: g.notes || '' })
    setShowEdit(g)
  }

  const pagesCount = Math.ceil(total / LIMIT)

  return (
    <div>
      <SectionHeader title="👥 Guests">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {events.length > 1 && (
            <select value={activeEventId} onChange={e => { setActiveEventId(e.target.value); setActiveEvent(events.find(ev => ev.id === e.target.value)) }}
              style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '8px 12px', borderRadius: 8, fontSize: 14 }}>
              {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </select>
          )}
          <Btn variant="ghost" size="sm" onClick={() => setShowImport(true)}>📥 Import Excel</Btn>
          <Btn variant="outline" size="sm" onClick={handleSendAll} disabled={sendingAll}>
            {sendingAll ? <><Spinner size={14} /> Sending...</> : '📧 Send All Invites'}
          </Btn>
          <Btn size="sm" onClick={() => setShowAdd(true)}>+ Add Guest</Btn>
        </div>
      </SectionHeader>

      {/* Invite progress bar */}
      {inviteStatus && inviteStatus.total > 0 && (
        <Card style={{ marginBottom: 16, padding: '14px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
            <span style={{ color: '#9e98b8' }}>Invitations sent</span>
            <span style={{ color: '#c9a84c', fontWeight: 600 }}>{inviteStatus.sent} / {inviteStatus.total}</span>
          </div>
          <Progress value={inviteStatus.sent} max={inviteStatus.total} color="#60a5fa" />
        </Card>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="🔍 Search guests..." style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#f0ecff', padding: '9px 14px', borderRadius: 8, fontSize: 14, flex: 1, minWidth: 200, outline: 'none' }} />
        {[['all', 'All'], ['pending', '⏳ Pending'], ['checked', '✅ Checked In'], ['invited', '📧 Invited']].map(([val, label]) => (
          <button key={val} onClick={() => { setStatusFilter(val); setPage(1) }}
            style={{ padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', background: statusFilter === val ? '#22222e' : 'transparent', border: statusFilter === val ? '1px solid rgba(201,168,76,0.4)' : '1px solid rgba(255,255,255,0.06)', color: statusFilter === val ? '#c9a84c' : '#9e98b8' }}>
            {label}
          </button>
        ))}
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Table headers={['Guest ID', 'Name', 'Email', 'Table', 'Invite', 'Status', 'Actions']} loading={loading}>
          {guests.length === 0 ? (
            <tr><td colSpan={7}><EmptyState icon="👤" title="No guests found" subtitle="Add guests manually or import from Excel" /></td></tr>
          ) : guests.map(g => (
            <tr key={g.id} style={{ cursor: 'default' }}>
              <Td><span style={{ fontFamily: 'monospace', fontSize: 12, background: '#22222e', padding: '2px 8px', borderRadius: 4, color: '#c9a84c' }}>{g.id}</span></Td>
              <Td>
                <div style={{ fontWeight: 500 }}>{g.name}</div>
                {g.notes && <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 2 }}>📌 {g.notes}</div>}
              </Td>
              <Td style={{ color: '#9e98b8', fontSize: 13 }}>{g.email}</Td>
              <Td style={{ color: '#9e98b8' }}>{g.table_no || '—'}</Td>
              <Td>
                <Badge variant={g.invitation_sent ? 'blue' : 'gray'}>{g.invitation_sent ? '✓ Sent' : 'Not sent'}</Badge>
              </Td>
              <Td>
                <Badge variant={g.checked_in ? 'green' : 'red'}>{g.checked_in ? 'Checked In' : 'Pending'}</Badge>
              </Td>
              <Td>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button title="View QR Code" onClick={() => setShowQR(g)} style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>QR</button>
                  <button title="Send Invitation" onClick={() => setShowEmail(g)} style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>📧</button>
                  <button title="Edit" onClick={() => openEdit(g)} style={{ background: '#22222e', border: '1px solid rgba(255,255,255,0.08)', color: '#9e98b8', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>✏️</button>
                  <button title="Delete" onClick={() => handleDelete(g.id, g.name)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', borderRadius: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}>✕</button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 13, color: '#9e98b8' }}>
        <span>Showing {guests.length} of {total} guests</span>
        {pagesCount > 1 && (
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: pagesCount }, (_, i) => i + 1).slice(Math.max(0, page - 3), page + 2).map(p => (
              <button key={p} onClick={() => setPage(p)}
                style={{ width: 32, height: 32, borderRadius: 6, border: p === page ? '1px solid #c9a84c' : '1px solid rgba(255,255,255,0.08)', background: p === page ? 'rgba(201,168,76,0.1)' : 'transparent', color: p === page ? '#c9a84c' : '#9e98b8', cursor: 'pointer', fontSize: 13 }}>
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Add Guest Modal */}
      {showAdd && (
        <Modal title="Add Guest" onClose={() => setShowAdd(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input label="Full Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required autoFocus />
            <Input label="Email Address" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Phone" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              <Input label="Table No." value={form.table_no} onChange={e => setForm(p => ({ ...p, table_no: e.target.value }))} />
            </div>
            <Input label="Notes (e.g. VIP, Vegetarian)" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            <Btn onClick={handleAdd} disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? 'Adding...' : 'Add Guest'}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Edit Guest Modal */}
      {showEdit && (
        <Modal title={`Edit — ${showEdit.name}`} onClose={() => setShowEdit(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Input label="Full Name" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            <Input label="Email Address" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Phone" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              <Input label="Table No." value={form.table_no} onChange={e => setForm(p => ({ ...p, table_no: e.target.value }))} />
            </div>
            <Input label="Notes" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            <Btn onClick={handleEdit} disabled={saving} style={{ width: '100%', justifyContent: 'center' }}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Btn>
          </div>
        </Modal>
      )}

      {/* QR Modal */}
      {showQR && (
        <Modal title="Guest QR Code" onClose={() => setShowQR(null)} width={380}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 18 }}>{showQR.name}</div>
              <div style={{ color: '#9e98b8', fontSize: 13, marginTop: 2 }}>{showQR.email} · Table {showQR.table_no || 'TBD'}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
              <div style={{ background: 'white', padding: 16, borderRadius: 12, display: 'inline-block' }}>
                <QRCodeSVG value={showQR.id} size={200} level="M" />
              </div>
            </div>
            <div style={{ background: '#22222e', borderRadius: 8, padding: '10px 14px', fontFamily: 'monospace', fontSize: 16, color: '#c9a84c', letterSpacing: '.1em', marginBottom: 12 }}>
              {showQR.id}
            </div>
            <p style={{ fontSize: 12, color: '#5a5470' }}>Security staff scans this QR code at the entrance</p>
            <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
              <Btn variant="ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { window.open(getGuestQR(showQR.id), '_blank') }}>
                ⬇ Download PNG
              </Btn>
              <Btn style={{ flex: 1, justifyContent: 'center' }} onClick={() => { handleSendOne(showQR); setShowQR(null) }}>
                📧 Send Invite
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Email Preview Modal */}
      {showEmail && activeEvent && (
        <Modal title="Send Invitation Email" onClose={() => setShowEmail(null)} width={560}>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: '#5a5470', marginBottom: 4 }}>TO</div>
            <div style={{ color: '#60a5fa', fontWeight: 500 }}>{showEmail.name} &lt;{showEmail.email}&gt;</div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: '#5a5470', marginBottom: 4 }}>SUBJECT</div>
            <div style={{ fontSize: 14 }}>{(activeEvent.email_subject || 'Your Invitation').replaceAll('{{eventName}}', activeEvent.name)}</div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: '#5a5470', marginBottom: 6 }}>BODY PREVIEW</div>
            <div style={{ background: '#22222e', borderRadius: 8, padding: 14, fontSize: 13, whiteSpace: 'pre-wrap', color: '#9e98b8', maxHeight: 260, overflowY: 'auto', lineHeight: 1.7, fontFamily: 'monospace' }}>
              {(activeEvent.email_template || '')
                .replaceAll('{{name}}', showEmail.name)
                .replaceAll('{{id}}', showEmail.id)
                .replaceAll('{{table}}', showEmail.table_no || 'TBD')
                .replaceAll('{{eventName}}', activeEvent.name)
                .replaceAll('{{date}}', activeEvent.date)
                .replaceAll('{{time}}', activeEvent.time)
                .replaceAll('{{venue}}', activeEvent.venue)}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, padding: '10px 14px', background: '#18181f', borderRadius: 8 }}>
            <div style={{ background: 'white', padding: 6, borderRadius: 6 }}>
              <QRCodeSVG value={showEmail.id} size={50} level="M" />
            </div>
            <div style={{ fontSize: 13, color: '#9e98b8' }}>
              <div style={{ fontWeight: 500, color: '#f0ecff', marginBottom: 2 }}>QR Code attached</div>
              Embedded in email and attached as PNG file
            </div>
          </div>
          <Btn onClick={() => { handleSendOne(showEmail); setShowEmail(null) }} style={{ width: '100%', justifyContent: 'center' }}>
            📧 Send Invitation Email
          </Btn>
        </Modal>
      )}

      {/* Import Modal */}
      {showImport && (
        <Modal title="Import Guests from Excel" onClose={() => setShowImport(false)}>
          <p style={{ color: '#9e98b8', fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>
            Upload an Excel (.xlsx) file with columns: <strong style={{ color: '#c9a84c' }}>Name, Email, Phone, Table, Notes</strong>
          </p>
          <Btn variant="ghost" onClick={handleDownloadTemplate} style={{ width: '100%', justifyContent: 'center', marginBottom: 16 }}>
            ⬇ Download Template
          </Btn>
          <div
            onClick={() => fileInputRef.current.click()}
            style={{ border: '2px dashed rgba(201,168,76,0.3)', borderRadius: 12, background: 'rgba(201,168,76,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10, padding: 36, textAlign: 'center', cursor: 'pointer', transition: 'all .15s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(201,168,76,0.08)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(201,168,76,0.04)'}
          >
            {importLoading ? <Spinner size={32} /> : <>
              <div style={{ fontSize: 42 }}>📊</div>
              <div style={{ fontWeight: 500 }}>Click to select Excel file</div>
              <div style={{ fontSize: 13, color: '#5a5470' }}>Supports .xlsx and .xls</div>
            </>}
          </div>
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleImportFile} />
          <div style={{ marginTop: 14, fontSize: 12, color: '#5a5470' }}>
            Duplicate emails (same event) will be skipped automatically.
          </div>
        </Modal>
      )}
    </div>
  )
}
