import { useEffect, useState } from 'react'
import Modal from '../../components/Modal'
import { journeyRequest } from '../../services/journeyApi'
import { readDemoUser } from '../../services/staffDemo'
import { PagedList, Search } from './OperationsUI'

export default function UserManagement() {
  const [users, setUsers] = useState(null)
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const demo = Boolean(readDemoUser())
  useEffect(() => {
    const ctrl = new AbortController()
    journeyRequest('/users', { signal: ctrl.signal }).then(setUsers).catch(err => { if (!ctrl.signal.aborted) setError(err.message) })
    return () => ctrl.abort()
  }, [])

  async function update() {
    setBusy(true)
    setError('')
    try {
      const updated = await journeyRequest('/users/' + target.id + '/access', {
        method: 'PATCH', body: JSON.stringify({ enabled: !target.enabled }),
      })
      setUsers(rows => rows.map(user => user.id === updated.id ? updated : user))
      setMessage(updated.name + (updated.enabled ? ' can sign in.' : ' can no longer access the app.'))
      setTarget(null)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  const filtered = users?.filter(user => [user.name, user.email, user.role, user.universityId].some(value =>
    value?.toLowerCase().includes(query.trim().toLowerCase())))
  return <>
    <h1>Account Access</h1>
    <p>Enable or suspend student and driver access. Booking and trip records are kept.</p>
    <Search value={query} onChange={setQuery} placeholder="Search by name, email, ID or role"/>
    {!target && error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    {!users && !error && <p role="status">Loading accounts…</p>}
    {users && <PagedList key={query} items={filtered} empty="No matching accounts.">
      {user => <article className="ao-card ao-settings-fields" key={user.id}>
        <div className="ao-between"><strong>{user.name}</strong><span className={'ao-tag ' + (user.enabled ? '' : 'neutral')}>{user.enabled ? 'Active' : 'Suspended'}</span></div>
        <small>{[user.email, user.universityId, user.role].filter(Boolean).join(' · ')}</small>
        {user.role !== 'ADMIN' && <button className="ao-secondary" disabled={demo} onClick={() => { setTarget(user); setError(''); setMessage('') }}>
          {user.enabled ? 'Suspend access' : 'Enable access'}
        </button>}
      </article>}
    </PagedList>}
    <Modal open={!!target} onClose={() => { if (!busy) { setTarget(null); setError('') } }} title={target?.enabled ? 'Suspend account?' : 'Enable account?'}>
      {target && <div className="ao-settings-fields">
        <strong>{target.name} · {target.role}</strong>
        <p>{target.enabled ? 'This account will lose access immediately.' : 'This account will be allowed to sign in again.'}</p>
        {error && <p role="alert">{error}</p>}
        <button className="ao-primary" disabled={busy} onClick={update}>{target.enabled ? 'Suspend access' : 'Enable access'}</button>
      </div>}
    </Modal>
  </>
}
