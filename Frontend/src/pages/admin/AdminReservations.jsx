import { useEffect, useState } from 'react'
import { readDemoUser } from '../../services/staffDemo'
import Modal from '../../components/Modal'
import IdPunchPanel from '../../components/IdPunchPanel'
import Icon from '../../components/Icon'
import { journeyRequest } from '../../services/journeyApi'
import { bookingSearch, downloadCsv, Metrics, OperationError, OperationTitle, PagedList, Search, statusText, tripTime, useOperations } from './OperationsUI'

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

function Deadline({ value }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((new Date(value).getTime() - now) / 1000))
  return <p className="ao-muted">Expires {tripTime(value)} · {seconds ? `${Math.floor(seconds / 60)}m ${seconds % 60}s left` : 'Expired'}</p>
}

export default function AdminReservations() {
  const { data, error, reload } = useOperations()
  const [query,setQuery] = useState('')
  const [filter,setFilter] = useState('ALL')
  const [date,setDate] = useState('')
  const [tripId,setTripId] = useState('')
  const [cancel,setCancel] = useState(null)
  const [reason,setReason] = useState('')
  const demo = Boolean(readDemoUser())
  const [scan,setScan] = useState(false)
  const [selected,setSelected] = useState('')
  const [busy,setBusy] = useState(false)
  const [issue,setIssue] = useState('')
  const [message,setMessage] = useState('')
  const tripsById = new Map((data?.trips ?? []).map(trip => [String(trip.id), trip]))
  const trips = (data?.trips ?? []).filter(trip => !date || trip.startTime?.slice(0,10) === date)
  const tripLabel = trip => trip ? [trip.routeName, trip.busNumber, trip.startTime?.slice(0,10), tripTime(trip.startTime)].filter(Boolean).join(' · ') : 'Unknown trip'
  const rows = (data?.reservations ?? []).filter(row => (!tripId || String(row.tripId) === tripId)
    && (!date || tripsById.get(String(row.tripId))?.startTime?.slice(0,10) === date) && bookingSearch(row,query))
  const count = status => rows.filter(row => row.status === status).length
  const matches = rows.filter(row => filter === 'ALL' || row.status === filter)
    .sort((a,b) => new Date(b.issuedAt) - new Date(a.issuedAt))
  const scanTrip = data?.running.find(trip => String(trip.id) === (selected || tripId)) || data?.running[0]

  async function change(path, options, success) {
    setBusy(true)
    setIssue('')
    setMessage('')
    try {
      const result = await journeyRequest(path, options)
      setMessage(typeof success === 'function' ? success(result) : success)
      reload()
      return true
    } catch (err) { setIssue(err.message); return false }
    finally { setBusy(false) }
  }

  return <>
    <OperationTitle title="Reservation Monitoring" status={error ? 'Refresh interrupted' : 'Reservation updates'} time={data?.refreshedAt}/>
    <OperationError error={error || issue} retry={error ? reload : null}/>
    {message && <p role="status">{message}</p>}
    <div className="ao-actions">
      <button className="ao-secondary" disabled={!matches.length} onClick={() => downloadCsv('unishut-reservations.csv', [
        ['Passenger','Student ID','Route','Bus','Departure','Seat','Status'],
        ...matches.map(row => [row.userName,row.studentId,row.routeName,row.busNumber,tripsById.get(String(row.tripId))?.startTime,row.seatNumber,row.status]),
      ])}><Icon name="download" size={16}/> Export results ({matches.length})</button>
      <button className="ao-primary" onClick={() => { setSelected(tripId); setScan(true) }}><Icon name="ticket" size={16}/> Check ID Pass</button>
    </div>
    <Metrics items={[[ 'Total bookings',rows.length,'ticket'],['Confirmed',count('CONFIRMED'),'check'],['Waitlist',count('WAITLISTED'),'users'],['Cancelled',count('CANCELLED'),'close']]}/>
    <div className="ao-booking-toolbar">
      <Search value={query} onChange={setQuery} placeholder="Search student, ID or route…"/>
      <div className="ao-fleet-filter"><Icon name="settings" size={18}/><select aria-label="Filter reservations by status" value={filter} onChange={event=>setFilter(event.target.value)}>{['ALL','BOARDED','CONFIRMED','WAITLISTED','OFFERED','HELD','CANCELLED'].map(status=><option key={status} value={status}>{statusText(status)} ({status==='ALL'?rows.length:count(status)})</option>)}</select></div>
    </div>
    <div className="ao-card ao-settings-fields">
      <label>Trip date <input className="input" type="date" value={date} onChange={event => { setDate(event.target.value); setTripId('') }}/></label>
      <label>Trip <select className="input" value={tripId} onChange={event => setTripId(event.target.value)}>
        <option value="">All trips</option>
        {trips.map(trip => <option key={trip.id} value={trip.id}>{tripLabel(trip)}</option>)}
      </select></label>
      {tripId && <div className="ao-between ao-actions">
        <small>Offers go to the first eligible passenger in the trip queue.</small>
        <button className="ao-primary" disabled={busy || demo || !(data?.reservations ?? []).some(row => String(row.tripId) === tripId && row.status === 'WAITLISTED')}
          onClick={() => change('/reservations/trip/' + tripId + '/offer-next', { method: 'POST' }, row =>
            `Seat offered to ${row.userName || 'passenger #' + row.userId}. Confirm by ${tripTime(row.expiresAt)}.`)}>Offer Next Seat</button>
      </div>}
    </div>
    {!data && !error ? <p role="status">Loading reservations…</p> : <PagedList key={filter+query+date+tripId} items={matches} empty="No matching reservations." columns={['Student','Student ID','Route','Bus','Departure','Seat / Queue','Status','Booked / Boarded','Action']}>
      {row => {
        const trip=tripsById.get(String(row.tripId))
        return <tr key={row.id}>
          <th scope="row">{row.userName || 'Passenger'}<small>Reservation #{row.id}</small></th>
          <td>{row.studentId || '—'}</td><td>{row.routeName || trip?.routeName || 'Campus trip'}</td>
          <td>{row.busNumber || trip?.busNumber || '—'}</td><td>{tripTime(trip?.startTime)}</td>
          <td>{row.seatNumber || (row.queuePosition ? `Standby #${row.queuePosition}` : 'Unassigned')}</td>
          <td><span className={'ao-tag '+(['BOARDED','CONFIRMED'].includes(row.status)?'':row.status==='CANCELLED'?'neutral':'warm')}>{statusText(row.status)}</span>{['OFFERED','HELD'].includes(row.status)&&row.expiresAt&&<Deadline value={row.expiresAt}/>}</td>
          <td>{row.boardedAt?'Boarded':'Booked'}<small>{tripTime(row.boardedAt || row.issuedAt)}</small></td>
          <td>{['CONFIRMED','WAITLISTED','HELD','OFFERED'].includes(row.status)?<button className="ao-secondary" disabled={busy||demo} onClick={()=>{setCancel(row);setReason('');setIssue('')}}>Cancel</button>:<span className="ao-muted">—</span>}</td>
        </tr>
      }}
    </PagedList>}
    <Modal open={!!cancel} onClose={() => !busy && setCancel(null)} title="Cancel reservation">
      {cancel && <form className="ao-settings-fields" onSubmit={async event => {
        event.preventDefault()
        if (await change('/reservations/' + cancel.id + '/cancel', { method: 'POST', body: JSON.stringify({ reason: reason.trim() }) }, 'Reservation cancelled.')) setCancel(null)
      }}>
        <strong>{cancel.userName || 'Passenger'} · {cancel.studentId || 'User #' + cancel.userId}</strong>
        <p>{tripLabel(tripsById.get(String(cancel.tripId)))}</p>
        <label>Cancellation reason <textarea className="input" required maxLength={300} value={reason} onChange={event => setReason(event.target.value)}/></label>
        {issue && <p role="alert">{issue}</p>}
        <button className="ao-primary" disabled={busy || !reason.trim()}>Confirm cancellation</button>
      </form>}
    </Modal>
    <Modal open={scan} onClose={() => setScan(false)} title="Verify boarding ID">
      {scanTrip ? <>
        <label className="ao-date">Active trip <select value={scanTrip.id} onChange={event => setSelected(event.target.value)}>
          {data.running.map(trip => <option key={trip.id} value={trip.id}>{trip.busNumber} · {trip.routeName}</option>)}
        </select></label>
        {demo ? <p>A signed-in administrator can verify the passenger’s ID on this trip.</p> : <IdPunchPanel key={scanTrip.id} tripId={scanTrip.id} onPunched={reload}/>}
      </> : <p>Open boarding on a trip before checking a pass.</p>}
    </Modal>
  </>
}
