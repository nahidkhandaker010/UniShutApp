import ShuttleRadar from '../../components/ShuttleRadar'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import { api } from '../../services/unishutApi'
import { reservationPath } from '../../services/journeyApi'
import { useAuth } from '../../context/AuthContext'
import '../../styles/student-dashboard.css'
import '../../styles/student-overview.css'

const operating = ['SCHEDULED', 'BOARDING', 'IN_PROGRESS']
const bookingLabels = {
  HELD: ['Seat on hold', 'Confirm your seat before the hold expires.', 'Confirm seat'],
  OFFERED: ['Seat offered', 'Claim your seat before the offer expires.', 'Claim seat'],
  CONFIRMED: ['Seat secured', 'Have your campus ID ready when boarding opens.', 'Open boarding pass'],
  WAITLISTED: ['On the waiting list', 'Your position updates as seats open up.', 'View waiting list'],
  BOARDED: ['You’re on board', 'Your ID punch has been confirmed.', 'View boarding status'],
}
const time = value => value ? new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState(null)
  const [retry, setRetry] = useState(0)
  const [gps, setGps] = useState(null)

  useEffect(() => {
    let active = true
    let timer
    async function load() {
      try {
        const result = await api.getDashboard('STUDENT', user.id)
        if (!active) return
        setData(result)
        setUpdated(new Date())
        setError('')
      } catch (err) {
        if (active) setError(err.message || 'Unable to load your dashboard.')
      } finally {
        if (active) timer = setTimeout(load, 15000)
      }
    }
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [user.id, retry])

  const trips = (data?.trips || [])
    .filter(trip => operating.includes(trip.status))
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const bookings = (data?.reservations || []).filter(item => bookingLabels[item.status] && trips.some(trip => trip.id === item.tripId))
  const booking = ['OFFERED', 'HELD', 'WAITLISTED', 'CONFIRMED', 'BOARDED']
    .map(status => bookings.find(item => item.status === status)).find(Boolean)
  const trip = trips.find(item => item.id === booking?.tripId) || trips.find(item => item.status === 'IN_PROGRESS') || trips[0]
  const bus = data?.buses.find(item => item.id === trip?.busId)
  const route = data?.routes.find(item => item.id === trip?.routeId)
  const tripId = trip?.id

  useEffect(() => {
    if (!tripId) return
    let active = true
    api.getTripLocation(tripId)
      .then(location => { if (active) setGps({ tripId, location }) })
      .catch(() => { if (active) setGps(null) })
    return () => { active = false }
  }, [tripId, updated])

  const location = gps?.tripId === tripId ? gps?.location : null
  const fresh = location?.timestamp && Date.now() - new Date(location.timestamp).getTime() < 120000
  const position = booking?.status === 'WAITLISTED' ? booking.queuePosition : null
  const [bookingTitle, bookingText, bookingAction] = bookingLabels[booking?.status] || [
    'No upcoming booking', 'Choose a departure to reserve a seat.', 'Browse schedules',
  ]

  return <div className="student-dashboard overview">
    <section className="overview-hero">
      <div className="overview-hero-copy">
        <span className="overview-label">Student dashboard</span>
        <h1>Hey, {user.name?.trim().split(/\s+/)[0] || 'there'}.</h1>
        <p>Find your next campus ride and keep your boarding pass close.</p>
      </div>
      <Link className="overview-primary" to="/student/trips">Find a ride <Icon name="arrowRight" size={18}/></Link>

    </section>

    {error && <div className="sd-error" role="alert">
      <span>{data ? 'Showing the last available data. ' : ''}{error}</span>
      <button onClick={() => setRetry(value => value + 1)}>Retry</button>
    </div>}

    {!data && !error && <div className="sd-loading" role="status">Loading shuttle and booking details…</div>}
    {data && <div className="overview-grid">
      <ShuttleRadar data={data} updated={updated} error={error}/>

      <section className="overview-card overview-boarding" aria-labelledby="overview-boarding-title">
        <header className="overview-card-header">
          <span className="overview-icon"><Icon name="ticket" size={21}/></span>
          <h2 id="overview-boarding-title">Your boarding</h2>
        </header>
        <div className="overview-booking-state">
          <strong>{position ? `Position #${position}` : bookingTitle}</strong>
          <p>{position ? `${position - 1} ahead of you` : bookingText}</p>
        </div>
        {booking && <div className="boarding-journey" aria-label="Reserved journey">
          <div><span>From</span><strong>{route?.origin || trip?.origin || 'Not available'}</strong></div>
          <Icon name="arrowRight" size={22}/>
          <div><span>To</span><strong>{route?.destination || trip?.destination || 'Not available'}</strong></div>
        </div>}
        {booking && <dl className="overview-boarding-details">
          <div><dt>{booking.seatNumber ? 'Assigned seat' : 'Shuttle'}</dt><dd>{booking.seatNumber || bus?.number || trip?.busNumber || 'Campus shuttle'}</dd></div>
          <div><dt>Departure</dt><dd>{time(trip?.startTime)}</dd></div>
        </dl>}
        <Link className="overview-card-link" to={booking ? reservationPath(booking) : '/student/trips'}>{bookingAction} <Icon name="arrowRight" size={17}/></Link>
      </section>
    </div>}

  </div>
}
