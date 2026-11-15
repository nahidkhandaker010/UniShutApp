import { useEffect, useState } from 'react'
import Modal from '../../components/Modal'
import Icon from '../../components/Icon'
import { api } from '../../services/unishutApi'
import { readDemoUser } from '../../services/staffDemo'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../utils/format'
import { OperationError, PagedList, Search, statusText } from './OperationsUI'

const emptyTrip = { routeId: '', busId: '', startTime: '', status: 'SCHEDULED', reserved: 0, waitlisted: 0, etaMin: 20, lat: 23.75, lng: 90.38 }
const statuses = ['SCHEDULED', 'BOARDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

export default function ManagementPage() {
  const { notify } = useToast()
  const demo = Boolean(readDemoUser())
  const [data, setData] = useState(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      const [trips, routes, buses] = await Promise.all([api.getTrips(), api.getRoutes(), api.getBuses()])
      setData({ trips, routes, buses })
    } catch (err) { setError(err.message) }
  }
  useEffect(() => { load() }, [])

  async function save(event) {
    event.preventDefault()
    if (demo || busy) return
    setBusy(true)
    try {
      await api.saveEntity('trips', { ...editing, routeId: Number(editing.routeId), busId: Number(editing.busId) })
      setEditing(null)
      notify('Trip saved.', 'success')
      await load()
    } catch (err) { notify(err.message, 'error') }
    finally { setBusy(false) }
  }
  async function remove() {
    if (demo || busy) return
    setBusy(true)
    try {
      await api.deleteEntity('trips', removing.id)
      setRemoving(null)
      notify('Trip deleted.', 'success')
      await load()
    } catch (err) { notify(err.message, 'error') }
    finally { setBusy(false) }
  }
  const routes = new Map(data?.routes.map(route => [String(route.id), route]))
  const buses = new Map(data?.buses.map(bus => [String(bus.id), bus]))
  const routeName = trip => routes.get(String(trip.routeId))?.name || trip.routeName || 'Missing route'
  const busName = trip => buses.get(String(trip.busId))?.number || trip.busNumber || 'Missing bus'
  const matches = data?.trips.filter(trip => [routeName(trip), busName(trip), statusText(trip.status), formatDateTime(trip.startTime)]
    .some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase())))
  const change = event => setEditing(current => ({ ...current, [event.target.name]: event.target.value }))

  return <section className="ao-trip-schedules">
    <p className="ao-trip-eyebrow">Admin operations</p>
    <h1>Trip Schedules</h1>
    <p className="ao-muted">Assign a shuttle and departure time to each route.</p>
    <div className="ao-actions">
      <button type="button" className="ao-primary" disabled={demo || !data} onClick={() => setEditing({ ...emptyTrip })}><Icon name="plus" size={16}/> Add Trip</button>
    </div>
    <Search value={query} onChange={setQuery} placeholder="Search route, bus or status…"/>
    <OperationError error={error} retry={load}/>
    {!data && !error && <p role="status">Loading trip schedules…</p>}
    {data && <PagedList key={query} items={matches} empty="No matching trips.">
      {trip => <article className="ao-card ao-trip-card" key={trip.id}>
        <div className="ao-between">
          <span className="ao-initial"><Icon name="bus" size={17}/></span>
          <div className="ao-trip-route"><h2>{routeName(trip)}</h2><small>{busName(trip)}</small></div>
          <span className={'ao-tag ' + (trip.status === 'CANCELLED' || trip.status === 'COMPLETED' ? 'neutral' : trip.status === 'SCHEDULED' ? 'warm' : '')}>{statusText(trip.status)}</span>
        </div>
        <dl className="ao-trip-details">
          <div><dt>Departure</dt><dd>{formatDateTime(trip.startTime)}</dd></div>
          <div><dt>Reserved seats</dt><dd>{trip.reserved ?? 0}/{buses.get(String(trip.busId))?.capacity ?? '—'}</dd></div>
        </dl>
        <div className="ao-actions">
          <button type="button" className="ao-secondary" disabled={demo} onClick={() => setEditing({ ...trip, startTime: trip.startTime?.slice(0, 16) ?? '' })}><Icon name="edit" size={15}/> Edit Trip</button>
          <button type="button" className="ao-secondary" disabled={demo} onClick={() => setRemoving(trip)}><Icon name="trash" size={15}/> Delete</button>
        </div>
      </article>}
    </PagedList>}
    <Modal open={!!editing} onClose={() => !busy && setEditing(null)} title={editing?.id ? 'Edit trip' : 'Add trip'}>
      {editing && <form className="ao-editor ao-trip-editor" onSubmit={save}>
        <label>Route<select required name="routeId" value={editing.routeId} onChange={change}><option value="">Select route</option>{data.routes.map(route => <option key={route.id} value={route.id}>{route.name}</option>)}</select></label>
        <label>Bus<select required name="busId" value={editing.busId} onChange={change}><option value="">Select bus</option>{data.buses.map(bus => <option key={bus.id} value={bus.id}>{bus.number} · {statusText(bus.status)}</option>)}</select></label>
        <label>Departure<input required type="datetime-local" name="startTime" value={editing.startTime} onChange={change}/></label>
        <label>Status<select name="status" value={editing.status} onChange={change}>{statuses.map(status => <option key={status} value={status}>{statusText(status)}</option>)}</select></label>
        <button className="ao-primary" disabled={busy}>{busy ? 'Saving…' : 'Save trip'}</button>
      </form>}
    </Modal>
    <Modal open={!!removing} onClose={() => !busy && setRemoving(null)} title="Delete trip?">
      {removing && <>
        <p>{routeName(removing)} · {formatDateTime(removing.startTime)}</p>
        <div className="ao-actions">
          <button type="button" className="ao-secondary" disabled={busy} onClick={() => setRemoving(null)}>Keep trip</button>
          <button type="button" className="ao-primary" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete trip'}</button>
        </div>
      </>}
    </Modal>
  </section>
}
