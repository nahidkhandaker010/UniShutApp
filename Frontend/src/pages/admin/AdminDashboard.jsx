import { useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingSearch, Metrics, OperationError, OperationTitle, Search, tripTime, useOperations } from './OperationsUI'
import { BookingCard } from './AdminReservations'

export default function AdminDashboard() {
  const { data, error, reload } = useOperations(true)
  const [query, setQuery] = useState('')
  const today = new Date().toDateString()
  const shifts = (data?.trips || []).filter(row => new Date(row.startTime).toDateString() === today)
    .sort((a,b) => new Date(a.startTime) - new Date(b.startTime))
  return <>
    <OperationTitle title="Live Dispatch" status={error ? 'Refresh interrupted' : 'Fleet operations'} time={data?.refreshedAt}/>
    <OperationError error={error} retry={reload}/>
    <div className="ao-actions">
      <Link className="ao-secondary" to="/admin/reservations">Passenger List</Link>
      <Link className="ao-secondary" to="/admin/trips">Trip Schedules</Link>
      <Link className="ao-secondary" to="/admin/live">Live Fleet</Link>
      <Link className="ao-secondary" to="/admin/analytics">Analytics</Link>
    </div>
    {!data ? !error && <p role="status">Loading dispatch…</p> : <>
      <Metrics items={[
        ['Active buses', data.buses.filter(bus => bus.status === 'ACTIVE').length, 'bus'],
        ['Routes', data.routes.length, 'route'],
        ['Bookings', data.reservations.filter(row => row.status !== 'CANCELLED').length, 'ticket'],
        ['Onboard', data.reservations.filter(row => row.status === 'BOARDED' && data.running.some(trip => trip.id === row.tripId)).length, 'users'],
      ]}/>
      <section className="ao-section">
        <div className="ao-between"><h2>Bus Tracking</h2><small>{data.running.filter(trip => trip.status === 'IN_PROGRESS').length} moving</small></div>
        {data.running.length === 0 && <p className="ao-empty">No trips are boarding or on the road.</p>}
        {data.running.slice(0,4).map(trip => {
          const gps = data.locations[trip.id]
          const fresh = gps?.timestamp && Date.now() - new Date(gps.timestamp).getTime() < 120000
          const capacity = data.buses.find(bus => bus.id === trip.busId)?.capacity
          return <article className="ao-card" key={trip.id}><div className="ao-between"><strong>{trip.busNumber}</strong><small>{trip.reserved ?? 0}/{capacity ?? '—'} seats</small></div>
            <p>{trip.routeName}</p>{capacity && <progress value={trip.reserved ?? 0} max={capacity} aria-label="Occupied seats"/>}
            <div className="ao-between"><small>{fresh && gps.speedKmh != null ? Math.round(gps.speedKmh) + ' km/h' : gps?.timestamp ? 'GPS updated ' + tripTime(gps.timestamp) : 'Waiting for GPS'}</small>
              <Link className="ao-link" to={'/admin/live?trip=' + trip.id}>Track →</Link></div>
          </article>
        })}
        <Link className="ao-secondary ao-wide" to="/admin/live">View Live Buses</Link>
      </section>
      <section className="ao-section">
        <div className="ao-between"><h2>Today’s Shifts</h2><Link className="ao-link" to="/admin/trips">View All</Link></div>
        {!shifts.length && <p className="ao-empty">No shifts scheduled today.</p>}
        {shifts.slice(0,5).map(trip => <article key={trip.id} className="ao-card ao-between">
          <div><strong>{trip.busNumber} · {tripTime(trip.startTime)}</strong><small>{trip.routeName} · {data.buses.find(bus => bus.id === trip.busId)?.driverName || 'Unassigned'}</small></div>
          <span className="ao-tag neutral">{trip.status.replaceAll('_', ' ')}</span>
        </article>)}
      </section>
      <section className="ao-section">
        <div className="ao-between"><h2>Reservations</h2><Link className="ao-link" to="/admin/reservations">View All</Link></div>
        <Search value={query} onChange={setQuery} placeholder="Search student, name or route…"/>
        {data.reservations.filter(row => bookingSearch(row,query)).sort((a,b) => new Date(b.issuedAt) - new Date(a.issuedAt)).slice(0,4)
          .map(row => <BookingCard key={row.id} row={row} trip={data.trips.find(trip => trip.id === row.tripId)}/>)}
        {!data.reservations.some(row => bookingSearch(row,query)) && <p className="ao-empty">No matching reservations.</p>}
      </section>
    </>}
  </>
}
