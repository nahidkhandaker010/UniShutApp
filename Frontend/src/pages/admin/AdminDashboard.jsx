import { useState } from 'react'
import DriverRotationPanel from '../../components/DriverRotationPanel'
import { Link } from 'react-router-dom'
import { bookingSearch, Metrics, OperationError, OperationTitle, PagedList, Search, tripTime, useOperations } from './OperationsUI'
import { BookingCard } from './AdminReservations'

export default function AdminDashboard() {
  const { data, error, reload } = useOperations()
  const [query, setQuery] = useState('')
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleQuery, setScheduleQuery] = useState('')
  const shifts = (data?.trips || []).filter(row => {
    const bus = data.buses.find(bus=>bus.id===row.busId)
    const route = data.routes.find(route=>route.id===row.routeId)
    return (!scheduleDate || row.startTime?.slice(0,10)===scheduleDate) && [bus?.number,bus?.plate,bus?.driverName,route?.origin,route?.destination,row.routeName].some(value=>String(value||'').toLowerCase().includes(scheduleQuery.trim().toLowerCase()))
  })
    .sort((a,b) => new Date(a.startTime) - new Date(b.startTime))
  return <>
    <OperationTitle title="Live Dispatch" status={error ? 'Refresh interrupted' : 'Fleet operations'} time={data?.refreshedAt}/>
    <OperationError error={error} retry={reload}/>
    <div className="ao-actions">
      <Link className="ao-secondary" to="/admin/reservations">Passenger List</Link>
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
      <DriverRotationPanel trips={data.trips} reload={reload}/>
      <section className="ao-section">
        <div className="ao-schedule-container">
        <div className="ao-between"><h2>Bus Trip Schedules</h2><Link className="ao-link" to="/admin/buses">Manage buses</Link></div>
        <p className="ao-muted">Schedules assigned during bus setup. Updates automatically.</p>
        <div className="ao-schedule-toolbar">
        <Search value={scheduleQuery} onChange={setScheduleQuery} placeholder="Search bus, route or driver…"/>
        <label className="ao-date">Departure date <input type="date" value={scheduleDate} onChange={event=>setScheduleDate(event.target.value)}/></label>
        </div>
        <PagedList caption="Allocated Bus Trip Schedule" key={scheduleDate+scheduleQuery} items={shifts} empty="No matching bus schedules." columns={['Bus','Driver','Source','Destination','Date','Departure','Seats','Status','Action']}>
          {trip=>{
            const bus=data.buses.find(bus=>bus.id===trip.busId)
            const route=data.routes.find(route=>route.id===trip.routeId)
            return <tr key={trip.id}><th scope="row">{bus?.number||trip.busNumber||'Unassigned'}<small>{bus?.plate||'—'}</small></th><td>{trip.assignedDriverName||bus?.driverName||'Unassigned'}</td><td>{route?.origin||trip.origin||'—'}</td><td>{route?.destination||trip.destination||'—'}</td><td>{trip.startTime?new Date(trip.startTime).toLocaleDateString(): '—'}</td><td>{tripTime(trip.startTime)}</td><td>{trip.reserved??0}/{bus?.capacity??'—'}<small>{bus?.capacity!=null?`${Math.max(0,bus.capacity-(trip.reserved??0))} available`:'Capacity unavailable'}</small></td><td><span className="ao-tag neutral">{trip.status.replaceAll('_',' ')}</span></td><td><Link className="ao-link" to={'/admin/live?trip='+trip.id}>Live Track</Link></td></tr>
          }}
        </PagedList>
        </div>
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
