import { useState } from 'react'
import Icon from '../../components/Icon'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/unishutApi'

export const tripTime = value => value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'
export const statusText = value => (value || 'Unknown').toLowerCase().replaceAll('_', ' ')
export const bookingSearch = (row, query) =>
  [row.userName, row.studentId, row.userId, row.routeName, row.busNumber, row.seatNumber].some(value => String(value ?? '').toLowerCase().includes(query.trim().toLowerCase()))

export function useOperations(withGps = false) {
  return useJourneyLoad(async () => {
    const [data, users] = await Promise.all([api.getDashboard('ADMIN'), api.getUsers()])
    const studentIds = new Map(users.filter(user => user.role === 'STUDENT').map(user => [user.id, user.universityId]))
    const reservations = data.reservations.map(row => ({ ...row, studentId: studentIds.get(row.userId) }))
    const running = data.trips.filter(trip => trip.status === 'IN_PROGRESS' || trip.status === 'BOARDING')
    const locations = withGps ? Object.fromEntries(await Promise.all(running.map(async trip =>
      [trip.id, await api.getTripLocation(trip.id).catch(() => null)]))) : {}
    return { ...data, reservations, running, locations, refreshedAt: new Date() }
  }, [], 15000, true)
}

export function downloadCsv(filename, rows) {
  const cell = value => {
    const text = String(value ?? '')
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function OperationError({ error, retry }) {
  return error ? <div className="ao-error" role="alert">{error} {retry && <button onClick={retry}>Retry</button>}</div> : null
}

export function OperationTitle({ title, status, time }) {
  return <><div className="ao-between ao-feed"><span><i/> {status}</span>{time && <span>Updated {tripTime(time)}</span>}</div><h1>{title}</h1></>
}

export function Metrics({ items }) {
  return <dl className="ao-metrics">{items.map(([label,value,icon]) => <div key={label}>
    <dt>{label}<Icon name={icon} size={15}/></dt><dd>{value}</dd>
  </div>)}</dl>
}

export function Search({ value, onChange, placeholder }) {
  return <label className="ao-search"><Icon name="search" size={18}/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)}/></label>
}

export function Filters({ items, value, onChange }) {
  return <div className="ao-filters">{items.map(([id,label]) =>
    <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>)}</div>
}

export function PagedList({ items, children, empty, columns, caption = 'Student reservations' }) {
  const [page, setPage] = useState(1)
  const perPage = 6
  const pages = Math.max(1, Math.ceil(items.length / perPage))
  const current = Math.min(page, pages)
  const start = (current - 1) * perPage
  if (!items.length) return <p className="ao-empty">{empty}</p>
  return <>
    {columns ? <div className="ao-sheet-scroll" tabIndex={0} role="region" aria-label={caption}><table className="ao-sheet"><caption className="ao-sheet-caption">{caption}</caption><thead><tr>{columns.map(column=><th key={column} scope="col">{column}</th>)}</tr></thead><tbody>{items.slice(start,start+perPage).map(children)}</tbody></table></div> : <div className="ao-list">{items.slice(start, start + perPage).map(children)}</div>}
    <footer className="ao-pages">
      <small>Showing {start + 1}–{Math.min(start + perPage, items.length)} of {items.length}</small>
      {pages > 1 && <div><button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">‹</button><strong>{current} / {pages}</strong><button disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Next page">›</button></div>}
    </footer>
  </>
}
