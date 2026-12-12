import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { journeyTime } from '../../services/journeyApi'
import { canBroadcast, useDriver } from './DriverWorkspace'
import { readDemoUser } from '../../services/staffDemo'

export default function DriverGps() {
  const { trip, bus, gps, startGps, stopGps } = useDriver()
  const demo = Boolean(readDemoUser())
  const available = canBroadcast(trip)
  const reporting = gps.active && gps.report && !gps.error
  const toggle = () => gps.active ? stopGps() : startGps()
  return <section className="dw-screen">
    <h1>GPS Service</h1>
    <p className="dw-center dw-muted">Live navigation</p>
    <div className="dw-gps-hero">
      <span className={`dw-gps-marker ${reporting ? 'active' : ''}`}><Icon name="location" size={34}/></span>
      <h2 aria-live="polite">{reporting ? demo ? 'GPS Demo is Active' : 'GPS is Active' : gps.active ? 'Waiting for GPS' : 'GPS is Off'}</h2>
      <p>{!available ? 'Open boarding for an assigned trip to enable GPS controls.' : demo ? 'Try the controls with sample data. Demo GPS does not use or share your location.' : reporting ? 'Your latest location is available to students tracking this shuttle.' : 'Allow browser location access to share this shuttle’s location.'}</p>
      <button type="button" role="switch" aria-label={demo ? 'Demo GPS broadcast' : 'Live GPS broadcast'} aria-checked={gps.active} className="dw-switch"
        disabled={!available && !gps.active} onClick={toggle}><span/></button>
      <strong className="dw-label">{demo ? 'Demo broadcast' : 'Live broadcast'} {gps.active ? 'enabled' : 'disabled'}</strong>
    </div>
    {gps.error && <p role="alert" className="dw-error">{gps.error}</p>}
    <div className="dw-panel">
      <h3>Location sharing</h3>
      <dl className="dw-rows">
        <div><dt>{demo ? 'Data source' : 'Driver location'}</dt><dd>{reporting ? demo ? 'Sample data' : 'Browser GPS' : gps.active ? 'Waiting for location' : 'Offline'}</dd></div>
        <div><dt>Last update</dt><dd>{journeyTime(gps.report?.timestamp)}</dd></div>
        <div><dt>Assigned shuttle</dt><dd>{bus?.number || '—'}</dd></div>
      </dl>
    </div>
    <dl className="dw-metrics">
      <div><dt>Speed</dt><dd>{gps.report?.speedKmh == null ? '—' : `${Math.round(gps.report.speedKmh)} km/h`}</dd></div>
      <div><dt>Accuracy</dt><dd>{gps.accuracy == null ? '—' : `±${Math.round(gps.accuracy)} m`}</dd></div>
      <div><dt>Seats open</dt><dd>{bus && trip ? Math.max(0, bus.capacity - (trip.reserved || 0)) : '—'}</dd></div>
    </dl>
    {available || gps.active ? <button type="button" className="dw-action" onClick={toggle}>{gps.active ? 'Turn Off GPS' : 'Turn On GPS'}</button>
      : <Link className="dw-action" to="/driver/trip">Go to Trip Control</Link>}
    <p className="dw-center dw-muted">Keep this browser open to continue sharing.</p>
  </section>
}
