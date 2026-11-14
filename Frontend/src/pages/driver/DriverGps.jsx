import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { journeyTime } from '../../services/journeyApi'
import { canBroadcast, useDriver } from './DriverWorkspace'

export default function DriverGps() {
  const { trip, bus, gps, startGps, stopGps } = useDriver()
  const reporting = gps.active && gps.report
  return <section className="dw-screen">
    <h1>GPS Service</h1>
    <p className="dw-center dw-muted">Live navigation</p>
    <div className="dw-gps-hero">
      <span className={`dw-gps-marker ${reporting ? 'active' : ''}`}><Icon name="location" size={34}/></span>
      <h2>{reporting ? 'GPS is Active' : gps.active ? 'Waiting for GPS' : 'GPS is Off'}</h2>
      <p>{reporting ? 'Your latest location is available to students tracking this shuttle.' : 'Share this shuttle’s location during boarding and throughout the trip.'}</p>
      <button type="button" role="switch" aria-label="Live GPS broadcast" aria-checked={gps.active} className="dw-switch"
        disabled={!canBroadcast(trip)} onClick={gps.active ? () => stopGps() : startGps}><span/></button>
      <strong className="dw-label">Live broadcast {gps.active ? 'enabled' : 'disabled'}</strong>
    </div>
    {gps.error && <p role="alert" className="dw-error">{gps.error}</p>}
    <div className="dw-panel">
      <h3>Location sharing</h3>
      <dl className="dw-rows">
        <div><dt>Driver phone</dt><dd>{reporting ? 'Primary source' : 'Offline'}</dd></div>
        <div><dt>Last update</dt><dd>{journeyTime(gps.report?.timestamp)}</dd></div>
        <div><dt>Assigned shuttle</dt><dd>{bus?.number || '—'}</dd></div>
      </dl>
    </div>
    <dl className="dw-metrics">
      <div><dt>Speed</dt><dd>{gps.report?.speedKmh == null ? '—' : `${Math.round(gps.report.speedKmh)} km/h`}</dd></div>
      <div><dt>Accuracy</dt><dd>{gps.accuracy == null ? '—' : `±${Math.round(gps.accuracy)} m`}</dd></div>
      <div><dt>Seats open</dt><dd>{bus && trip ? Math.max(0, bus.capacity - (trip.reserved || 0)) : '—'}</dd></div>
    </dl>
    {canBroadcast(trip) ? <button className="dw-action" onClick={gps.active ? () => stopGps() : startGps()}>{gps.active ? 'Turn Off GPS' : 'Turn On GPS'}</button>
      : <Link className="dw-action" to="/driver/trip">Go to Trip Control</Link>}
    <p className="dw-center dw-muted">Keep this browser open to continue sharing.</p>
  </section>
}
