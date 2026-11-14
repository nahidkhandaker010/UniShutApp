import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { journeyApi, journeyTime } from '../../services/journeyApi'
import { useDriver } from './DriverWorkspace'

const actions = { SCHEDULED: ['Open Boarding', 'BOARDING'], BOARDING: ['Start Trip', 'IN_PROGRESS'], IN_PROGRESS: ['Complete & End Trip', 'COMPLETED'] }
const statuses = { SCHEDULED: 'Scheduled', BOARDING: 'Boarding Open', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' }

export default function DriverTrip() {
  const { data, trip, trips, bus, route, setSelected, gps, stopGps, reload, preview } = useDriver()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function update(status) {
    if (status === 'COMPLETED' && !window.confirm('Mark this trip completed?')) return
    setBusy(true)
    setError('')
    try {
      if (preview) preview.setStatus(status)
      else await journeyApi.state(trip.id, status)
      if (status === 'COMPLETED') stopGps()
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  const next = actions[trip?.status]
  const report = gps.report
  return <section className="dw-screen">
    <h1>Trip Control</h1>
    {!data ? <p className="dw-center">Loading assignment…</p> : !trip ? <p className="dw-panel">No active trip assigned. Ask the administrator to assign a shuttle and schedule.</p> : <>
      {trips.length > 1 && <label className="dw-select">Assigned trip<select value={trip.id} onChange={event => setSelected(event.target.value)}>
        {trips.map(item => <option key={item.id} value={item.id}>{item.busNumber} · {journeyTime(item.startTime)}</option>)}
      </select></label>}
      <div className="dw-panel">
        <div className="dw-line"><strong><Icon name="bus" size={19}/> {bus?.number || trip.busNumber}</strong><span className="dw-pill">Assigned</span></div>
        <h2>{trip.origin} → {trip.destination}</h2>
        <p className="dw-muted">Scheduled departure · {journeyTime(trip.startTime)}</p>
      </div>
      <div className="dw-panel">
        <span className="dw-label">Current status</span>
        <h2 className="dw-accent">{statuses[trip.status]}</h2>
        <div className="dw-line"><span>{report?.speedKmh == null ? 'Speed unavailable' : `${Math.round(report.speedKmh)} km/h`}</span>
          <Link to="/driver/tracking">{gps.active && report ? 'GPS reporting' : 'Open GPS Service'}</Link></div>
      </div>
      <dl className="dw-metrics">
        <div><dt>Seats taken</dt><dd>{trip.reserved ?? 0}/{bus?.capacity ?? '—'}</dd></div>
        <div><dt>ETA</dt><dd>{trip.etaMin == null ? '—' : `${trip.etaMin} min`}</dd></div>
        <div><dt>Waitlisted</dt><dd>{trip.waitlisted ?? 0}</dd></div>
      </dl>
      <div className="dw-panel">
        <h3>Route stops</h3>
        <ol className="dw-stops">{(route?.stops?.length ? route.stops : [trip.origin, trip.destination]).map((stop,index) => <li key={index}>{stop}</li>)}</ol>
        {report && <p className="dw-muted">
          Latest GPS · {report.latitude?.toFixed(5)}, {report.longitude?.toFixed(5)}
        </p>}
      </div>
      {error && <p className="dw-error" role="alert">{error}</p>}
      {next && <button className={`dw-action ${next[1] === 'COMPLETED' ? 'dw-dark-action' : ''}`} disabled={busy} onClick={() => update(next[1])}>{busy ? 'Updating…' : next[0]}</button>}
    </>}
  </section>
}
