import { useState } from 'react'
import { journeyRequest } from '../services/journeyApi'

export default function IdPunchPanel({ tripId, onPunched }) {
  const [studentId, setStudentId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function punch(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const result = await journeyRequest('/journeys/id-punch', { method: 'POST', body: JSON.stringify({ tripId: Number(tripId), studentId: studentId.replace(/\s/g, '') }) })
      setMessage(`Boarding confirmed: ${result.userName} · ${result.seatNumber}`)
      setStudentId(''); onPunched?.()
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  return <section className="surface card"><h2>Student ID punch</h2><p className="muted small">Administrator boarding confirmation.</p><form onSubmit={punch} className="stack"><label className="label">Student ID<input className="input" value={studentId} onChange={event => setStudentId(event.target.value)} inputMode="numeric" pattern="[0-9 ]{9,16}" required placeholder="9-digit student ID" maxLength={16}/></label><button className="btn btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Confirm ID Punch'}</button>{error && <p role="alert" className="error-text">{error}</p>}{message && <p role="status">{message}</p>}</form></section>
}
