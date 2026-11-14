import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/api'
import { journeyRequest } from '../../services/journeyApi'

const endpoint = '/admin/driver-applications'

function ApplicationReview({ application, driver, buses, onApproved }) {
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])

  async function reviewPhoto() {
    setError('')
    try {
      const response = await api(endpoint + '/' + application.id + '/photo')
      if (!response.ok) throw new Error('Could not load the submitted ID photo.')
      setPhoto(URL.createObjectURL(await response.blob()))
    } catch (err) { setError(err.message) }
  }

  async function approve(event) {
    event.preventDefault()
    if (!window.confirm('Approve this application and create a driver account?')) return
    const initialPassword = new FormData(event.currentTarget).get('initialPassword')
    setBusy(true)
    setError('')
    try {
      await journeyRequest(endpoint + '/' + application.id + '/approve', {
        method: 'POST', body: JSON.stringify({ initialPassword }),
      })
      onApproved()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  async function assignBus(event) {
    event.preventDefault()
    const busId = new FormData(event.currentTarget).get('busId')
    if (!busId || !driver) return
    setBusy(true)
    setError('')
    try {
      await journeyRequest('/buses/' + busId + '/driver/' + driver.id, { method: 'PUT' })
      onApproved()
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  return <article className="surface card stack">
    <div className="row-between"><strong>{application.name}</strong><span className="badge">{application.status}</span></div>
    <p>{application.staffId} · {application.email} · {application.mobile}</p>
    <div><button type="button" className="btn btn-ghost" onClick={photo ? () => setPhoto(null) : reviewPhoto}>{photo ? 'Hide ID photo' : 'View ID photo'}</button></div>
    {photo && <img src={photo} alt="Submitted campus ID card" style={{ maxWidth: '100%', maxHeight: 360, objectFit: 'contain' }}/>}
    {application.status === 'PENDING' && <form className="stack" onSubmit={approve}>
      {!application.passwordReady && <label className="label">Initial password for this older application
        <input className="input" type="password" autoComplete="new-password" name="initialPassword" minLength={8} maxLength={72} required/>
        <small>Use at least 8 characters with an uppercase letter and a number. Share it privately with the driver.</small>
      </label>}
      <div><button className="btn btn-primary" disabled={busy}>{busy ? 'Approving…' : 'Approve driver'}</button></div>
    </form>}
    {application.status === 'APPROVED' && driver && <form className="stack" onSubmit={assignBus}>
      <label className="label">Assign an available shuttle
        <select className="select" name="busId" required defaultValue="">
          <option value="" disabled>Select a shuttle</option>
          {buses.filter(bus => !bus.driverId).map(bus => <option key={bus.id} value={bus.id}>{bus.number}</option>)}
        </select>
      </label>
      <div><button className="btn btn-primary" disabled={busy || buses.every(bus => bus.driverId)}>Assign shuttle</button></div>
      <small>Assigned shuttles: {buses.filter(bus => bus.driverId === driver.id).map(bus => bus.number).join(', ') || 'None yet'}</small>
    </form>}
    {error && <p className="notice danger" role="alert">{error}</p>}
  </article>
}

export default function DriverApplications() {
  const { data, error, reload } = useJourneyLoad(async () => {
    const [applications, users, buses] = await Promise.all([
      journeyRequest(endpoint), journeyRequest('/users'), journeyRequest('/buses'),
    ])
    return { applications, users, buses }
  }, [], 0)
  return <>
    <PageHeader title="Driver Applications" description="Review campus ID photos and approve driver accounts."/>
    {error && <div role="alert">{error} <button onClick={reload}>Retry</button></div>}
    {!data && !error && <p>Loading applications…</p>}
    {data?.applications.length === 0 && <p>No driver applications yet.</p>}
    <div className="stack">{data?.applications.map(item => <ApplicationReview key={item.id} application={item} buses={data.buses}
      driver={data.users.find(user => user.role === "DRIVER" && user.email === item.email)} onApproved={reload}/>)}</div>
  </>
}
