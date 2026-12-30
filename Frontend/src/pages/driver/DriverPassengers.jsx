import { useState } from 'react'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { journeyRequest, journeyTime } from '../../services/journeyApi'
import { useDriver } from './DriverWorkspace'
import { useAuth } from '../../context/AuthContext'
import { readExtension } from './DriverSettings'
import { Link } from 'react-router-dom'

function csvCell(value) {
  const text = String(value ?? '')
  return '"' + (/^[\s\u0000-\u001f]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
}

export default function DriverPassengers() {
  const {user}=useAuth()
  const extension=readExtension(user.id)
  const [gracePassenger,setGracePassenger]=useState(null)
  const { trip, bus } = useDriver()
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const { data, error, reload } = useJourneyLoad(
    () => trip ? journeyRequest('/reservations/trip/' + trip.id) : Promise.resolve([]), [trip?.id]
  )
  const passengers = (data || []).filter(row => ['CONFIRMED', 'BOARDED', 'WAITLISTED', 'OFFERED', 'HELD'].includes(row.status))
  const boards = passengers.filter(row => row.status === 'BOARDED')
  const waiting = passengers.filter(row => row.status !== 'BOARDED')
  const groups = { All: passengers, Boarded: boards, Waiting: waiting }
  const visible = groups[filter].filter(row => `${row.userName || ''} ${row.seatNumber || ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  function exportList() {
    const rows = [['Passenger', 'Seat', 'Status'], ...visible.map(row => [row.userName, row.seatNumber, row.status])]
    const url = URL.createObjectURL(new Blob([rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `unishut-passengers-${trip.id}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <section className="dw-screen">
    <h1>Passenger List</h1>
    {error && <p className="dw-error" role="alert">{error} <button onClick={reload}>Retry</button></p>}
    {!trip ? <p className="dw-panel">Select an assigned trip to see its passengers.</p> : <>
      <div className="dw-panel">
        <h2>{bus?.number || trip.busNumber} · {journeyTime(trip.startTime)}</h2>
        <p>{trip.origin} → {trip.destination}</p>
      </div>
      <dl className="dw-metrics">
        <div><dt>Boarded</dt><dd>{data ? boards.length : '—'}</dd></div>
        <div><dt>Waiting</dt><dd>{data ? waiting.length : '—'}</dd></div>
        <div><dt>Capacity</dt><dd>{bus?.capacity ?? '—'}</dd></div>
      </dl>
      <label className="dw-search"><Icon name="search" size={19}/><input placeholder="Search name or seat" aria-label="Search name or seat" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <div className="dw-filters">{Object.entries(groups).map(([name, rows]) => <button type="button" key={name} aria-pressed={name === filter} onClick={() => setFilter(name)}>{name} ({rows.length})</button>)}</div>
      {visible.length ? <ul className="dw-passengers">{visible.map(row => <li key={row.id}>
        <span className="dw-seat">{row.serialNumber ?? '—'}</span>
        <div><strong>{row.userName || 'Passenger'}</strong><small>{row.seatNumber || (row.queuePosition ? `Queue #${row.queuePosition}` : 'Seat pending')}</small></div>
        <div className="dw-passenger-right"><span className={`dw-pill ${row.status === 'BOARDED' ? 'boarded' : ''}`}>{row.status.toLowerCase()}</span>
        {row.status==='CONFIRMED'&&<button className="dw-grace-button" type="button" onClick={()=>setGracePassenger(row)}><Icon name="clock" size={14}/> Grace Time +{extension} min</button>}</div>
      </li>)}</ul> : <p className="dw-center dw-muted">{data ? 'No passengers match this filter.' : !error && 'Loading passengers…'}</p>}
      <div className="dw-panel dw-hardware-note"><strong>Late passenger flexibility</strong><p>Boarding extensions will become available after RFID integration. No extra time is applied yet.</p><Link className="dw-accent" to="/driver/settings">Set extension duration →</Link></div>
      <div className="dw-exports">
        <button disabled={!visible.length} onClick={exportList}><Icon name="download" size={18}/> Export CSV</button>
        <button disabled={!visible.length} onClick={() => window.print()}>Print or save PDF</button>
      </div>
    </>}
    <Modal open={!!gracePassenger} onClose={()=>setGracePassenger(null)} title="Grace time"><p><strong>{gracePassenger?.userName || 'Passenger'}</strong> · {extension} extra minutes</p><p>RFID integration is pending. This preview does not extend the reservation deadline.</p><button type="button" className="dw-action" onClick={()=>setGracePassenger(null)}>Got it</button></Modal>
  </section>
}
