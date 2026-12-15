import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/unishutApi'
import { JourneyTitle,JourneyNotice,JourneyLoading,JourneyEmpty } from '../../components/JourneyUI'
import { journeyTime,reservationPath } from '../../services/journeyApi'
const day = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
export default function StudentReservations() {
  const { user } = useAuth()
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer) }, [])
  const { data, error, reload } = useJourneyLoad(() => Promise.all([api.getReservations(user.id), api.getTrips()]).then(([reservations, trips]) => ({ reservations, trips })), [user.id])
  const today = day(now)
  const passes = (data?.reservations || []).map(reservation => ({ reservation, trip: data.trips.find(trip => trip.id === reservation.tripId) }))
    .filter(({ trip }) => trip?.startTime && day(trip.startTime) === today)
    .sort((a, b) => new Date(b.reservation.issuedAt || b.trip.startTime) - new Date(a.reservation.issuedAt || a.trip.startTime) || b.reservation.id - a.reservation.id)
  const category = ({ reservation, trip }) => reservation.status === 'CANCELLED' || trip.status === 'CANCELLED' ? 'Cancelled' : reservation.status === 'BOARDED' || trip.status === 'COMPLETED' ? 'Completed' : 'Active'
  return <div className="journey-page"><JourneyTitle title="My Passes" description="Today’s passes · Newest first"/><JourneyNotice error={error} retry={reload}/>
    {!data && !error ? <JourneyLoading/> : data && (!passes.length ? <JourneyEmpty text="No passes for today" label="Find a ride" to="/student/trips"/> : <div className="j-pass-groups">{['Active', 'Completed', 'Cancelled'].map(name => {
      const items = passes.filter(pass => category(pass) === name)
      return <section className={`j-pass-category j-pass-category-${name.toLowerCase()}`} key={name}><h2>{name}<span>{items.length}</span></h2>{!items.length ? <p className="j-pass-empty">No {name.toLowerCase()} passes today.</p> : <div className="j-trip-list">{items.map(({ reservation: r, trip }) => <article className="j-trip-card" key={r.id}>
        <div className="j-section-label"><span className="j-chip">{r.busNumber || trip.busNumber || 'Campus shuttle'}</span><span>{r.status === 'BOARDED' && trip.status !== 'COMPLETED' ? 'BOARDED' : name === 'Completed' ? 'COMPLETED' : name === 'Cancelled' ? 'CANCELLED' : r.status}</span></div>
        <h2>{r.routeName || trip.routeName || 'Campus trip'}</h2><p>{journeyTime(trip.startTime)} · {r.seatNumber || (r.queuePosition ? `Queue #${r.queuePosition}` : `Reservation #${r.id}`)}</p>
        {name !== 'Cancelled' && <Link className="j-primary" to={reservationPath(r)}>{name === 'Completed' ? 'View pass' : r.status === 'WAITLISTED' ? 'View waitlist' : r.status === 'OFFERED' ? 'Claim offered seat' : r.status === 'HELD' ? 'Confirm held seat' : 'Open pass'}</Link>}
      </article>)}</div>}</section>
    })}</div>)}
  </div>
}
