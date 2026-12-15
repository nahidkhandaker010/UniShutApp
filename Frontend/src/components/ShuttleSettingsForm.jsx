import { useEffect, useState } from 'react'
import { journeyRequest } from '../services/journeyApi'

export default function ShuttleSettingsForm() {
  const [settings, setSettings] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { let active = true; journeyRequest('/shuttle-settings').then(value => { if(active) setSettings(value) }).catch(error => { if(active) setMessage(error.message) }); return () => { active = false } }, [])
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('')
    try { setSettings(await journeyRequest('/shuttle-settings', { method: 'PUT', body: JSON.stringify(settings) })); setMessage('Settings saved. New bookings use the updated expiry; existing bookings keep their deadline.') }
    catch(error) { setMessage(error.message) } finally { setBusy(false) }
  }
  return <section className="ao-card ao-settings-fields"><h2>Shuttle schedule &amp; booking timing</h2><p>Morning starts at midnight. Set when afternoon and evening begin.</p>{message && <p role="status">{message}</p>}{settings && <form className="ao-settings-fields" onSubmit={save}>{[['boardingExpiryMinutes','ID scan deadline after confirmation (minutes)',1,1440],['afternoonStartHour','Afternoon starts (hour, 0–23)',1,22],['eveningStartHour','Evening starts (hour, 0–23)',settings.afternoonStartHour + 1,23]].map(([key,label,min,max]) => <label key={key}>{label}<input className="input" type="number" required min={min} max={max} value={settings[key]} onChange={event => setSettings({...settings,[key]:Number(event.target.value)})}/></label>)}<button className="ao-primary" disabled={busy}>{busy ? 'Saving…' : 'Save shuttle settings'}</button></form>}</section>
}
