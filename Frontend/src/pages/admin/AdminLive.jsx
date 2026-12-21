import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icon'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/unishutApi'
import { OperationError, OperationTitle, tripTime, useOperations } from './OperationsUI'

export default function AdminLive() {
  const [params,setParams] = useSearchParams()
  const { data,error,reload } = useOperations()
  const trip = params.get('trip') ? data?.trips.find(item => String(item.id) === params.get('trip')) : data?.running[0] || data?.trips[0]
  const gps = useJourneyLoad(() => trip ? api.getTripLocation(trip.id) : Promise.resolve(null), [trip?.id])
  const location = gps.data
  return <>
    <Link className="ao-link" to="/admin/buses"><Icon name="arrowLeft" size={17}/> Back to buses</Link>
    <OperationTitle title="Bus Live Tracking" status={error || gps.error ? 'Refresh interrupted' : 'Selected bus tracking'} time={data?.refreshedAt}/>
    <OperationError error={error || gps.error} retry={error ? reload : gps.reload}/>
    {trip ? <>
      <label className="ao-date">Trip <select value={trip.id} onChange={event => setParams({ trip: event.target.value })}>
        {data.trips.map(item => <option key={item.id} value={item.id}>{item.busNumber} · {item.routeName}</option>)}
      </select></label>
      <section className="ao-live-map" aria-label="Bus location interface awaiting integration"><div className="ao-live-map-grid" aria-hidden="true"/><div className="ao-live-map-message"><span><Icon name="map" size={34}/></span><h2>{trip.busNumber || 'Selected bus'}</h2><strong>Live location view</strong><p>Location integration is pending. The bus position will appear here once connected.</p></div></section>
      <article className="ao-card"><h2>{trip.origin} → {trip.destination}</h2>
        <p>{trip.busNumber} · {trip.status.replaceAll('_', ' ')} · {tripTime(trip.startTime)}</p>
        {location ? <><p>{location.latitude}, {location.longitude}</p>
          <p className="ao-muted">Last reported {tripTime(location.timestamp)}{location.speedKmh != null && ' · ' + Math.round(location.speedKmh) + ' km/h'}</p>
          <a className="ao-link" target="_blank" rel="noreferrer" href={'https://www.openstreetmap.org/?mlat=' + encodeURIComponent(location.latitude) + '&mlon=' + encodeURIComponent(location.longitude)}>Open location on map ↗</a></> : <p className="ao-muted">No GPS reading available for this trip.</p>}
      </article>
    </> : <p className="ao-empty">{data ? 'No trips available.' : 'Loading fleet…'}</p>}
  </>
}
