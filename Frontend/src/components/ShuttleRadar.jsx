import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { api } from '../services/unishutApi'
import { useAuth } from '../context/AuthContext'

const normalize = value => String(value || '').trim().toLocaleLowerCase()
const time = value => value ? new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'

function LocationSearch({ label, value, onChange, locations }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const matches = query.trim() ? locations.filter(name => normalize(name).includes(normalize(query))) : []
  return <div className="radar-location">
    <label htmlFor={`radar-${label}`}>{label}</label>
    <div className="radar-search"><Icon name="search" size={16}/><input id={`radar-${label}`} autoComplete="off" value={open ? query : value} placeholder="Type a location…" onFocus={() => { setQuery(value); setOpen(true) }} onBlur={() => setOpen(false)} onChange={event => { setQuery(event.target.value); onChange(''); setOpen(true) }}/></div>
    {open && <div className="radar-suggestions">{!query.trim() ? <p>Start typing to find your location.</p> : matches.length ? matches.map(name => <button type="button" key={name} onMouseDown={event => event.preventDefault()} onClick={() => { onChange(name); setQuery(name); setOpen(false) }}><Icon name="location" size={15}/>{name}</button>) : <p>No matching locations.</p>}</div>}
  </div>
}

function RadarBus({ trip, bus, origin, destination, updated }) {
  const [gps, setGps] = useState(null)
  useEffect(() => {
    let active = true
    setGps(null)
    api.getTripLocation(trip.id).then(result => { if (active) setGps(result) }).catch(() => {})
    return () => { active = false }
  }, [trip.id, updated])
  const fresh = gps?.timestamp && Date.now() - new Date(gps.timestamp).getTime() < 120000
  const capacity = bus?.capacity
  const reserved = trip.reserved
  return <article className="radar-bus">
    <div className="overview-trip"><strong>{bus?.number || trip.busNumber || 'Campus shuttle'}</strong><span>{trip.status === 'IN_PROGRESS' ? 'En route' : trip.status === 'BOARDING' ? 'Boarding' : 'Scheduled'}</span></div>
    <div className="overview-route"><strong>{origin}</strong><Icon name="arrowRight" size={18}/><strong>{destination}</strong></div>
    <dl className="overview-metrics"><div><dt>Departure</dt><dd>{time(trip.startTime)}</dd></div><div><dt>Allocated seats</dt><dd>{reserved ?? '—'} / {capacity ?? '—'}</dd></div><div><dt>ETA</dt><dd>{fresh && trip.etaMin != null ? `${trip.etaMin} min` : 'Unavailable'}</dd></div></dl>
    <p className="overview-gps">{capacity != null && reserved != null ? `${Math.max(0, capacity - reserved)} seats available · ` : ''}{fresh ? 'Live GPS active' : 'Waiting for current GPS data'}</p>
    <Link className="overview-card-link" to={`/student/live?trip=${trip.id}`}>Open live tracking <Icon name="arrowRight" size={17}/></Link>
  </article>
}

export default function ShuttleRadar({ data, updated, error }) {
  const { user } = useAuth()
  const storageKey = `unishut.saved-route.${user.id}`
  const [savedRoute, setSavedRoute] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey))
      return typeof saved?.from === 'string' && typeof saved?.to === 'string' ? saved : null
    } catch { return null }
  })
  const [from, setFrom] = useState(savedRoute?.from || '')
  const [to, setTo] = useState(savedRoute?.to || '')
  const [saveMessage, setSaveMessage] = useState('')
  const isSaved = savedRoute && ((savedRoute.from === from && savedRoute.to === to) || (savedRoute.from === to && savedRoute.to === from))
  function saveLocation() {
    try {
      const route = { from, to }
      localStorage.setItem(storageKey, JSON.stringify(route))
      setSavedRoute(route)
      setSaveMessage('Saved on this device · Swap for return.')
    } catch { setSaveMessage('Unable to save on this device. Please try again.') }
  }
  const routes = data.routes || []
  const locations = [...new Set(routes.flatMap(route => [route.origin, route.destination]).filter(Boolean).map(name => name.trim()))].sort((a, b) => a.localeCompare(b))
  const matches = data.trips.filter(trip => ['SCHEDULED', 'BOARDING', 'IN_PROGRESS'].includes(trip.status)).map(trip => {
    const route = routes.find(route => route.id === trip.routeId)
    return { trip, origin: route?.origin || trip.origin, destination: route?.destination || trip.destination }
  }).filter(item => {
    const bus = data.buses.find(bus => bus.id === item.trip.busId)
    const capacity = bus?.capacity
    const reserved = item.trip.reserved
    return from && to && normalize(item.origin) === normalize(from) && normalize(item.destination) === normalize(to)
      && capacity != null && reserved != null && Number(capacity) > Number(reserved)
  }).sort((a, b) => new Date(a.trip.startTime) - new Date(b.trip.startTime)).slice(0, 2)
  return <section className="overview-card overview-radar" aria-labelledby="overview-radar-title">
    <header className="overview-card-header"><span className="overview-icon"><Icon name="location" size={21}/></span><h2 id="overview-radar-title">Shuttle radar</h2><span className="overview-status radar-refresh" role="img" aria-label={error ? 'Showing last saved data' : 'Automatically refreshes every 15 seconds'} title={error ? 'Showing last saved data' : 'Automatically refreshes every 15 seconds'}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.5-1L20 9M4 15l2.4 3A7 7 0 0 0 17.9 17"/></svg></span></header>
    <div className="radar-filters"><LocationSearch label="From" value={from} onChange={setFrom} locations={locations}/><button className="radar-swap" type="button" aria-label="Swap source and destination" onClick={() => { setFrom(to); setTo(from) }}><Icon name="arrowRight" size={18}/><Icon name="arrowLeft" size={18}/></button><LocationSearch label="To" value={to} onChange={setTo} locations={locations}/></div>
    <div className="radar-save"><button type="button" disabled={!from || !to || from === to || !!isSaved} onClick={saveLocation}><Icon name={isSaved ? 'check' : 'location'} size={14}/>{isSaved ? 'Location saved' : 'Save my location'}</button><span role="status">{saveMessage || (savedRoute ? 'Saved on this device · Swap for return.' : 'Save your route for next time.')}</span></div>
    <div className="radar-results" aria-live="polite">{!from || !to ? <p className="radar-hint">Search and select both locations to find your shuttle.</p> : from === to ? <p className="radar-hint">Choose two different locations.</p> : !matches.length ? <p className="radar-hint">No upcoming buses for {from} → {to}.</p> : <><p className="radar-hint">{matches.length} {matches.length === 1 ? 'shuttle' : 'shuttles'} on this route</p>{matches.map(item => <RadarBus key={item.trip.id} {...item} bus={data.buses.find(bus => bus.id === item.trip.busId)} updated={updated}/>)}</>}</div>
  </section>
}
