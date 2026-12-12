import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import { useAuth } from '../../context/AuthContext'
import { journeyApi } from '../../services/journeyApi'
import { readDemoUser } from '../../services/staffDemo'
import { formatDateTime, formatTime } from '../../utils/format'
import { canBroadcast, useDriver } from './DriverWorkspace'

const steps = [
  ['SCHEDULED', 'Scheduled', 'Open Boarding', 'BOARDING'],
  ['BOARDING', 'Boarding Open', 'Start Trip', 'IN_PROGRESS'],
  ['IN_PROGRESS', 'In Progress', 'Complete & End Trip', 'COMPLETED'],
]
const shortcuts = [
  ['/driver/tracking', 'location', 'GPS Service'],
  ['/driver/scan', 'ticket', 'ID Punch'],
  ['/driver/passengers', 'users', 'Passengers'],
]

export default function DriverDashboard() {
  const { user } = useAuth()
  const { data, error, trip, trips, bus, route, setSelected, gps, stopGps, reload } = useDriver()
  const [pending, setPending] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const demo = Boolean(readDemoUser())
  const current = steps.findIndex(([status]) => status === trip?.status)
  const step = steps[current]
  const fresh = gps.active && gps.report?.timestamp && Date.now() - new Date(gps.report.timestamp).getTime() < 120000
  const start = trip?.origin || route?.origin
  const end = trip?.destination || route?.destination
  const stops = route?.stops?.length ? route.stops : [start, end].filter(Boolean)
  const beforeDeparture = trip?.status === 'SCHEDULED' || trip?.status === 'BOARDING'
  const nextStop = beforeDeparture ? stops[1] : null
  const eta = (fresh || demo) && Number.isFinite(trip?.etaMin) ? trip.etaMin : null
  const loadPercent = bus?.capacity > 0 ? Math.round((trip?.reserved ?? 0) / bus.capacity * 100) : null

  async function update() {
    if (!trip || !step || demo || updating) return
    setUpdating(true)
    setFeedback(null)
    try {
      await journeyApi.state(trip.id, step[3])
      if (step[3] === 'COMPLETED') stopGps()
      setPending(false)
      setFeedback({ text: step[3] === 'COMPLETED' ? 'Trip completed.' : step[2] === 'Start Trip' ? 'Trip started.' : 'Boarding is open.' })
      reload()
    } catch (err) { setFeedback({ error: true, text: err.message }) }
    finally { setUpdating(false) }
  }

  return <section className="dw-screen dw-dashboard">
    <div className="dw-dash-intro">
      <span className="dw-label dw-accent">Driver workspace</span>
      <h1>Trip Control</h1>
      <p className="dw-muted">Hi, {user.name.trim().split(/\s+/)[0]}. Manage your assigned shuttle and boarding from here.</p>
    </div>
    {trips.length > 1 && <label className="dw-select">Assigned trip
      <select value={trip.id} disabled={updating || pending} onChange={event => { setSelected(event.target.value); setFeedback(null) }}>
        {trips.map(item => <option key={item.id} value={item.id}>{item.busNumber} · {formatDateTime(item.startTime)}</option>)}
      </select>
    </label>}
    {feedback && !pending && <p className={feedback.error ? 'dw-error' : 'dw-result'} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    {!data && !error && <p className="dw-panel" role="status">Loading assignment…</p>}
    {data && !trip && <div className="dw-panel">
      <h2>No trip assigned</h2>
      <p className="dw-muted">Ask an administrator to assign you a shuttle and schedule a trip.</p>
      <Link className="dw-accent" to="/driver/history">View trip history →</Link>
    </div>}
    {trip && <>
      <article className="dw-dash-hero">
        <div className="dw-line">
          <strong><span className="dw-dash-icon"><Icon name="bus" size={20}/></span>{bus?.number || trip.busNumber || 'Assigned shuttle'}</strong>
          <span className="dw-dash-badge">Assigned</span>
        </div>
        <h2>{start && end ? `${start} → ${end}` : trip.routeName || route?.name || 'Assigned route'}</h2>
        <p><Icon name="clock" size={16}/> Scheduled departure · {formatDateTime(trip.startTime)}</p>
        <ol className="dw-shift-steps" aria-label="Trip progress">
          {steps.map(([id, label], index) => <li key={id} data-reached={index <= current} aria-current={index === current ? 'step' : undefined}>{label}</li>)}
        </ol>
      </article>
      <div className="dw-panel dw-dash-status">
        <div className="dw-line">
          <div><span className="dw-label">Current status</span><h2 className="dw-accent">{step?.[1]}</h2></div>
          <span className={'dw-pill ' + (canBroadcast(trip) ? 'boarded' : '')}>{canBroadcast(trip) ? 'Shift active' : 'Awaiting departure'}</span>
        </div>
        <div className="dw-line dw-muted">
          <span>{fresh && gps.report.speedKmh != null ? `${Math.round(gps.report.speedKmh)} km/h` : 'Speed unavailable'}</span>
          <Link to="/driver/tracking"><Icon name="location" size={15}/> {demo ? 'Demo GPS' : fresh ? 'GPS reporting' : gps.active ? 'Waiting for GPS' : 'GPS off'}</Link>
        </div>
        {gps.error && <p role="status" className="dw-muted">{gps.error}</p>}
      </div>
      <dl className="dw-metrics dw-dash-metrics">
        <div><dt>Reserved seats</dt><dd>{trip.reserved ?? 0}/{bus?.capacity ?? '—'}</dd><small>{loadPercent != null ? `${loadPercent}% reserved` : `${trip.waitlisted ?? 0} waitlisted`}</small></div>
        <div><dt>ETA</dt><dd className="dw-accent">{eta != null ? `${eta} min` : '—'}</dd><small>{eta == null ? 'Unavailable' : demo ? 'Sample estimate' : 'Estimated'}</small></div>
        <div><dt>Next stop</dt><dd>{nextStop || '—'}</dd><small>{nextStop ? 'Planned' : 'Not confirmed'}</small></div>
      </dl>
      {stops.length > 0 && <div className="dw-panel">
        <div className="dw-line"><h3>Route Progression</h3><small className="dw-muted">{stops.length} planned stops</small></div>
        <ol className="dw-dash-stops">{stops.map((stop, index) => <li key={index}><span>{stop}</span>
          {index === 0 ? <small>Departure</small> : index === stops.length - 1 ? <small>Terminal</small> : null}
        </li>)}</ol>
      </div>}
      <div className="dw-panel dw-dash-corridor">
        <h3><Icon name="route" size={18}/> Corridor GPS</h3>
        <p className="dw-muted">{fresh ? `Last report at ${formatTime(gps.report.timestamp)}` : canBroadcast(trip) ? 'Open GPS Service to start sharing your location.' : 'GPS sharing becomes available once boarding opens.'}</p>
        <Link className="dw-accent" to="/driver/tracking">Open GPS Service →</Link>
      </div>
      {step && <div className="dw-trip-action">
        <button type="button" className="dw-action" disabled={demo || updating || Boolean(error)}
          onClick={() => { if (step[3] === 'COMPLETED') { setFeedback(null); setPending(true) } else update() }}>
          {updating ? 'Updating…' : step[2]}
        </button>
        {demo && <p className="dw-muted">Trip controls are available after regular driver sign-in.</p>}
      </div>}
    </>}
    <nav aria-label="Driver tools" className="dw-dash-tools">
      {shortcuts.map(([to, icon, label]) => <Link key={to} to={to}><Icon name={icon} size={21}/><span>{label}</span></Link>)}
    </nav>
    <Modal open={pending} onClose={() => !updating && setPending(false)} title="Complete this trip?">
      <p>This ends the trip and stops GPS sharing.</p>
      {feedback?.error && <p className="dw-error" role="alert">{feedback.text}</p>}
      <button type="button" className="dw-action" disabled={updating || step?.[3] !== 'COMPLETED'} onClick={update}>{updating ? 'Completing…' : 'Confirm completion'}</button>
    </Modal>
  </section>
}
