import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import busPhoto from '../../assets/dashboard-background.jpg'
import { api } from '../../services/unishutApi'
import { journeyRequest } from '../../services/journeyApi'
import { downloadCsv, Metrics, OperationError, OperationTitle, PagedList, Search, statusText, useOperations } from './OperationsUI'

const blankBus = { number: '', plate: '', capacity: 28, status: 'ACTIVE', driverId: null }
const blankRoute = { name: '', origin: '', destination: '', distanceKm: '', stops: [] }

export default function FleetOperations({ kind }) {
  const isBus = kind === 'buses'
  const { data, error, reload } = useOperations(isBus)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [editor, setEditor] = useState(null)
  const [drivers, setDrivers] = useState([])
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState('')
  const [notice, setNotice] = useState('')
  const buses = data?.buses ?? []
  const routes = data?.routes ?? []
  const runs = data?.running ?? []
  const fleet = data?.[kind] ?? []
  const activeRoute = route => data.trips.some(trip => trip.routeId === route.id && ['SCHEDULED','BOARDING','IN_PROGRESS'].includes(trip.status))
  const moving = bus => runs.some(trip => trip.busId === bus.id && trip.status === 'IN_PROGRESS')
  const activeBuses = buses.filter(bus => bus.status === "ACTIVE").length
  const group = (item, key) => key === 'all' || (isBus
    ? key === 'moving' ? moving(item) : item.status === key
    : key === 'active' ? activeRoute(item) : !activeRoute(item))
  const filters = isBus ? [
    ['all','All'], ['ACTIVE','Active'], ['moving','In transit'], ['INACTIVE','Inactive'], ['MAINTENANCE','Maintenance'],
  ] : [['all','All'], ['active','Active'], ['inactive','Inactive']]
  const visible = fleet.filter(item => group(item, filter) && [
    item.id, item.name, item.number, item.plate, item.driverName, item.origin, item.destination, ...(item.stops || []),
  ].some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase())))

  async function open(item) {
    setIssue('')
    if (isBus) {
      try { setDrivers((await journeyRequest('/users')).filter(user => user.role === 'DRIVER' && user.enabled !== false)) }
      catch (err) { setIssue(err.message); return }
    }
    const value = item ?? (isBus ? blankBus : blankRoute)
    const scheduled = isBus && item ? data.trips.filter(trip => trip.busId === item.id && trip.status === 'SCHEDULED' && new Date(trip.startTime) > new Date()).sort((a,b) => new Date(a.startTime)-new Date(b.startTime))[0] : null
    const assigned = routes.find(route => route.id === scheduled?.routeId)
    setEditor({ ...value, routeId: assigned?.id || '', routeName: assigned?.name || '', origin: assigned?.origin || 'Campus', destination: assigned?.destination || '', distanceKm: assigned?.distanceKm || '', startTime: scheduled?.startTime?.slice(0,16) || '', tripId: scheduled?.id, stops: (assigned?.stops || value.stops || []).join('\n') })
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setIssue('')
    try {
      const payload = isBus ? { ...editor, capacity: Number(editor.capacity), stops: undefined } : {
        ...editor, distanceKm: Number(editor.distanceKm),
        stops: editor.stops.split(/\r?\n/).map(stop => stop.trim()).filter(Boolean),
      }
      if (isBus) {
        const bus = await api.saveEntity('buses', { id: editor.id, number: editor.number, plate: editor.plate, capacity: Number(editor.capacity), status: editor.status, driverId: editor.driverId })
        setEditor(current => ({...current,id:bus.id}))
        const stops = editor.stops.split(/\r?\n/).map(stop=>stop.trim()).filter(Boolean)
        const previous = routes.find(route=>route.id===Number(editor.routeId))
        const same = previous && previous.name===editor.routeName && previous.origin===editor.origin && previous.destination===editor.destination && Number(previous.distanceKm)===Number(editor.distanceKm) && JSON.stringify(previous.stops)===JSON.stringify(stops)
        const route = same ? previous : await api.saveEntity('routes', {name:editor.routeName,origin:editor.origin,destination:editor.destination,distanceKm:Number(editor.distanceKm),stops})
        const existing = data.trips.find(trip=>trip.id===editor.tripId)
        await api.saveEntity('trips', {...existing,id:editor.tripId,busId:bus.id,routeId:route.id,startTime:editor.startTime,status:existing?.status||'SCHEDULED'})
      } else await api.saveEntity(kind, payload)
      setEditor(null)
      setNotice(isBus ? 'Bus saved.' : 'Route saved.')
      reload()
    } catch (err) { setIssue(err.message) }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!window.confirm('Delete this record?')) return
    setBusy(true)
    setIssue('')
    try {
      await api.deleteEntity(kind, editor.id)
      setEditor(null)
      reload()
    } catch (err) { setIssue(err.message) }
    finally { setBusy(false) }
  }

  function download() {
    downloadCsv('unishut-fleet.csv', [['Bus','Plate','Capacity','Driver','Status'],
      ...visible.map(bus => [bus.number,bus.plate,bus.capacity,bus.driverName,bus.status])])
  }

  const field = (name,label,props = {}) => <label>{label}<input required value={editor[name] ?? ''}
    onChange={event => setEditor({ ...editor, [name]: event.target.value })} {...props}/></label>
  return <>
    <OperationTitle title={isBus ? 'Bus Management' : 'Route Operations'} status={error ? 'Refresh interrupted' : isBus && data ? 'Live updates: ' + activeBuses + ' of ' + buses.length + ' buses active' : 'Fleet updates'} time={data?.refreshedAt}/>
    <OperationError error={error || (!editor && issue)} retry={error ? reload : null}/>
    {notice && <p className="ao-muted" role="status">{notice}</p>}
    <Metrics items={isBus ? [
      ['Total fleet',buses.length,'bus'],['Active fleet',activeBuses,'check'],
      ['In transit',buses.filter(moving).length,'location'],['Maintenance',buses.filter(bus => bus.status === 'MAINTENANCE').length,'settings'],
    ] : [['Total routes',routes.length,'route'],['Active runs',runs.length,'bus'],['Inactive routes',routes.filter(route => !activeRoute(route)).length,'clock']]}/>
    <div className="ao-fleet-toolbar">
      <button className="ao-primary" onClick={() => open()}>+ {isBus ? 'Add Bus' : 'Add New Route'}</button>
    <Search value={query} onChange={setQuery} placeholder={isBus ? 'Search bus ID, plate or driver…' : 'Search route, stop or destination…'}/>
      <div className="ao-fleet-filter"><Icon name="settings" size={18}/><select aria-label="Filter buses by status" value={filter} onChange={event=>setFilter(event.target.value)}>{filters.map(([key,label])=><option key={key} value={key}>{label} ({fleet.filter(item=>group(item,key)).length})</option>)}</select></div>
    </div>
    {!data && !error ? <p role="status">Loading operations…</p> : <PagedList key={query + filter} items={visible} empty={isBus ? 'No matching buses.' : 'No matching routes.'}>
      {item => isBus ? <BusCard key={item.id} bus={item} data={data} moving={moving(item)} edit={() => open(item)}/>
        : <RouteCard key={item.id} route={item} data={data} active={activeRoute(item)} edit={() => open(item)}/>}
    </PagedList>}
    {isBus && <div className="ao-actions"><button className="ao-secondary" onClick={download} disabled={!visible.length}><Icon name="download" size={16}/> Download</button></div>}
    <Modal open={!!editor} onClose={() => { if (!busy) setEditor(null) }} title={(editor?.id ? 'Edit ' : 'Add ') + (isBus ? 'bus' : 'route')}>
      {editor && <form className="ao-editor ao-bus-grid" onSubmit={save}>
        {isBus ? <>
          {field('number','Bus number')}{field('plate','Plate')}{field('capacity','Capacity',{ type: 'number', min: 1 })}
          <label>Status<select value={editor.status} onChange={event => setEditor({ ...editor, status: event.target.value })}>
            {['ACTIVE','INACTIVE','MAINTENANCE'].map(value => <option key={value}>{value}</option>)}
          </select></label>
          <label>Assigned driver<select value={editor.driverId ?? ''} onChange={event => setEditor({ ...editor, driverId: Number(event.target.value) || null })}>
            <option value="">Unassigned</option>
            {editor.driverId && !drivers.some(driver => driver.id === editor.driverId) && <option value={editor.driverId}>{editor.driverName || 'Current driver'}</option>}
            {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
          </select></label>
          <h3 className="ao-grid-wide">Route &amp; departure</h3>
          <label className="ao-grid-wide">Existing route<select value={editor.routeId} onChange={event=>{const route=routes.find(route=>route.id===Number(event.target.value));setEditor({...editor,routeId:event.target.value,routeName:route?.name||'',origin:route?.origin||'Campus',destination:route?.destination||'',distanceKm:route?.distanceKm||'',stops:(route?.stops||[]).join('\n')})}}><option value="">Create a route</option>{routes.map(route=><option key={route.id} value={route.id}>{route.origin} → {route.destination}</option>)}</select></label>
          {field('routeName','Route name')}{field('startTime','Departure',{type:'datetime-local'})}
          {field('origin','Source')}{field('destination','Destination')}
          {field('distanceKm','Distance (km)',{type:'number',min:0.1,step:'0.1'})}
          <label>Stops in travel order<textarea required rows={3} value={editor.stops} placeholder="One stop per line" onChange={event=>setEditor({...editor,stops:event.target.value})}/></label>
          <small className="ao-grid-wide">Updates this bus’s next scheduled departure. Route edits are saved separately to protect other buses.</small>
        </> : <>
          {field('name','Route name')}{field('origin','Origin')}{field('destination','Destination')}
          {field('distanceKm','Distance (km)',{ type: 'number', min: 0.1, step: '0.1' })}
          <label>Stops in route order, one per line<textarea rows={5} required value={editor.stops}
            onChange={event => setEditor({ ...editor, stops: event.target.value })}/></label>
        </>}
        <OperationError error={issue}/>
        <div className="ao-actions">
          {editor.id && <button type="button" className="ao-secondary" onClick={remove} disabled={busy}>Delete</button>}
          <button className="ao-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>}
    </Modal>
  </>
}

function BusCard({ bus, data, moving, edit }) {
  const current = data.running.find(item => item.busId === bus.id)
  const trip = current ?? data.trips.filter(item => item.busId === bus.id && item.status === 'SCHEDULED' && new Date(item.startTime) >= new Date())
    .sort((a,b) => new Date(a.startTime) - new Date(b.startTime))[0]
  const gps = current && data.locations[current.id]
  const route = trip && data.routes.find(item => item.id === trip.routeId)
  const seats = trip?.reserved ?? 0
  const capacity = bus.capacity > 0 ? bus.capacity : null
  const occupancy = capacity ? Math.round(seats / capacity * 100) : null
  const fresh = gps?.timestamp && Date.now() - new Date(gps.timestamp).getTime() < 120000
  return <article className="ao-card ao-bus">
    <div className="ao-bus-photo"><img src={busPhoto} alt="UIU shuttle fleet reference"/><span className="ao-photo-label">Fleet reference</span>
      <span className={moving || bus.status !== 'ACTIVE' ? 'ao-tag warm' : 'ao-tag'}>{moving ? 'In transit' : statusText(bus.status)}</span></div>
    <div className="ao-between ao-muted"><span>{bus.plate}</span><span>{bus.capacity} seats</span></div>
    <div className="ao-between ao-bus-info">
      <div><h2>{bus.number}</h2><small className="fleet-driver"><Icon name="user" size={14}/>{bus.driverName || 'Unassigned'}</small></div>
      <div className="fleet-route"><small>Route</small><strong>{route ? route.origin + ' \u2192 ' + route.destination : trip?.routeName || 'No assigned trip'}</strong></div>
    </div>
    <div className="fleet-telemetry">
      <div className="ao-between">
        <span><Icon name="location" size={15}/>{fresh
          ? gps.speedKmh == null ? 'GPS active' : Math.round(gps.speedKmh) + ' km/h \u00b7 GPS active'
          : gps?.timestamp ? 'GPS update is stale' : 'GPS unavailable'}</span>
        {trip && capacity && <strong>{seats}/{capacity} ({occupancy}%)</strong>}
      </div>
      {trip && capacity && <progress max={capacity} value={seats} aria-label="Occupied seats"/>}
    </div>
    <div className="ao-actions">{trip && <Link className="ao-primary" to={'/admin/live?trip=' + trip.id}><Icon name="location" size={16}/> Live Track</Link>}
      <button className="ao-secondary fleet-edit" onClick={edit} aria-label={'Edit ' + bus.number}><Icon name="edit" size={17}/></button></div>
  </article>
}

function RouteCard({ route, data, active, edit }) {
  const trips = data.trips.filter(trip => trip.routeId === route.id)
  const assigned = new Set(trips.filter(trip => ['SCHEDULED','BOARDING','IN_PROGRESS'].includes(trip.status)).map(trip => trip.busId))
  return <article className="ao-card ao-route">
    <div className="ao-between"><h2>{route.origin} → {route.destination}</h2><span className={active ? 'ao-tag' : 'ao-tag neutral'}>{active ? 'Active' : 'Inactive'}</span></div>
    <div className="ao-between ao-muted"><span>{route.name}</span><span>{route.distanceKm ?? '—'} km</span></div>
    <ol className="ao-stops">{route.stops?.map((stop,index) => <li key={index}>{stop}</li>)}</ol>
    <div className="ao-between ao-muted"><span>{assigned.size} assigned buses</span><span>{trips.length} trips</span></div>
    <div className="ao-actions"><button className="ao-secondary" onClick={edit}><Icon name="edit" size={16}/> Edit Route</button>
      <button className="ao-secondary" onClick={edit}><Icon name="location" size={16}/> Manage Stops</button></div>
  </article>
}
