import { useState } from 'react'
import Modal from '../../components/Modal'
import IdPunchPanel from '../../components/IdPunchPanel'
import Icon from '../../components/Icon'
import { journeyRequest } from '../../services/journeyApi'
import { bookingSearch, downloadCsv, Filters, Metrics, OperationError, OperationTitle, PagedList, Search, statusText, tripTime, useOperations } from './OperationsUI'

export function BookingCard({ row, trip, children }) {
  const initials = row.userName?.trim().split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase()
  const tone = ['BOARDED','CONFIRMED'].includes(row.status) ? '' : row.status === 'CANCELLED' ? 'neutral' : 'warm'
  return <article className="ao-card ao-booking">
    <div className="ao-booking-head"><span className="ao-initial">{initials || 'U'}</span>
      <div><h2>{row.userName || 'Passenger'}</h2><small>{row.studentId ? 'Student ID ' + row.studentId : 'User ID ' + row.userId}</small></div><span className={'ao-tag ' + tone}>{statusText(row.status)}</span></div>
    <div className="ao-between"><strong>{row.routeName || trip?.routeName || 'Campus trip'}</strong><span>{tripTime(trip?.startTime)} · {row.busNumber || trip?.busNumber || '—'}</span></div>
    <div className="ao-between ao-muted"><span>{row.seatNumber ? 'Seat ' + row.seatNumber : row.queuePosition ? 'Standby #' + row.queuePosition : 'Seat unassigned'}</span>
      <span>{row.boardedAt ? 'Boarded ' + tripTime(row.boardedAt) : 'Booked ' + tripTime(row.issuedAt)}</span></div>
    {children}
  </article>
}

export default function AdminReservations() {
  const { data, error, reload } = useOperations()
  const [query,setQuery] = useState('')
  const [filter,setFilter] = useState('ALL')
  const [date,setDate] = useState('')
  const [scan,setScan] = useState(false)
  const [selected,setSelected] = useState('')
  const [busy,setBusy] = useState(false)
  const [issue,setIssue] = useState('')
  const [message,setMessage] = useState('')
  const rows = data?.reservations ?? []
  const count = status => rows.filter(row => row.status === status).length
  const matches = rows.filter(row => (filter === 'ALL' || row.status === filter) && bookingSearch(row,query)
    && (!date || data.trips.find(trip => trip.id === row.tripId)?.startTime?.slice(0,10) === date))
    .sort((a,b) => new Date(b.issuedAt) - new Date(a.issuedAt))
  const scanTrip = data?.running.find(trip => String(trip.id) === selected) || data?.running[0]

  async function change(path, method, success) {
    setBusy(true)
    setIssue('')
    setMessage('')
    try {
      await journeyRequest(path,{ method })
      setMessage(success)
      reload()
    } catch (err) { setIssue(err.message) }
    finally { setBusy(false) }
  }

  return <>
    <OperationTitle title="Reservation Monitoring" status={error ? 'Refresh interrupted' : 'Reservation updates'} time={data?.refreshedAt}/>
    <OperationError error={error || issue} retry={error ? reload : null}/>
    {message && <p role="status">{message}</p>}
    <div className="ao-actions">
      <button className="ao-secondary" disabled={!matches.length} onClick={() => downloadCsv('unishut-reservations.csv', [
        ['Passenger','Student ID','User ID','Route','Bus','Seat','Status','Booked'],
        ...matches.map(row => [row.userName,row.studentId,row.userId,row.routeName,row.busNumber,row.seatNumber,row.status,row.issuedAt]),
      ])}><Icon name="download" size={16}/> Export Passenger List</button>
      <button className="ao-primary" onClick={() => setScan(true)}><Icon name="ticket" size={16}/> Check ID Pass</button>
    </div>
    <Metrics items={[[ 'Total bookings',rows.length,'ticket'],['Confirmed',count('CONFIRMED'),'check'],['Waitlist',count('WAITLISTED'),'users'],['Cancelled',count('CANCELLED'),'close']]}/>
    <Search value={query} onChange={setQuery} placeholder="Search student, ID or route…"/>
    <label className="ao-date">Trip date <input type="date" value={date} onChange={event => setDate(event.target.value)}/></label>
    <Filters value={filter} onChange={setFilter} items={['ALL','BOARDED','CONFIRMED','WAITLISTED','OFFERED','HELD','CANCELLED']
      .map(status => [status, statusText(status) + ' (' + (status === 'ALL' ? rows.length : count(status)) + ')'])}/>
    {!data && !error ? <p role="status">Loading reservations…</p> : <PagedList key={filter+query+date} items={matches} empty="No matching reservations.">
      {row => <BookingCard key={row.id} row={row} trip={data.trips.find(trip => trip.id === row.tripId)}>
        <div className="ao-actions">
          {row.status === 'WAITLISTED' && <button className="ao-primary" disabled={busy} onClick={() => change('/reservations/trip/' + row.tripId + '/offer-next','POST','Seat offered to the first passenger in line.')}>Offer Next Seat</button>}
          {['CONFIRMED','WAITLISTED','HELD','OFFERED'].includes(row.status) && <button className="ao-secondary" disabled={busy}
            onClick={() => { if (window.confirm('Cancel this reservation and release its seat or queue position?')) change('/reservations/' + row.id,'DELETE','Reservation cancelled.') }}>Cancel reservation</button>}
        </div>
      </BookingCard>}
    </PagedList>}
    <Modal open={scan} onClose={() => setScan(false)} title="Verify boarding ID">
      {scanTrip ? <>
        <label className="ao-date">Active trip <select value={scanTrip.id} onChange={event => setSelected(event.target.value)}>
          {data.running.map(trip => <option key={trip.id} value={trip.id}>{trip.busNumber} · {trip.routeName}</option>)}
        </select></label>
        <IdPunchPanel key={scanTrip.id} tripId={scanTrip.id} onPunched={reload}/>
      </> : <p>Open boarding on a trip before checking a pass.</p>}
    </Modal>
  </>
}
