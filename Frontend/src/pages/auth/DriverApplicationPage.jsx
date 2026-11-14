import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthFrame from '../../components/AuthFrame'
import Icon from '../../components/Icon'
import { journeyRequest } from '../../services/journeyApi'
import './driver-application.css'

const login = '/login?role=DRIVER'

export default function DriverApplicationPage() {
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (!photo || photo.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(photo.type)) {
      setError('Choose a JPG or PNG image up to 2 MB.')
      return
    }
    const application = Object.fromEntries(['name', 'staffId', 'email', 'mobile', 'pin']
      .map(key => [key, String(fields.get(key)).trim()]))
    const password = String(fields.get('password') || '')
    if (!/^(?=.*[A-Z])(?=.*[0-9]).{8,}$/u.test(password) || new TextEncoder().encode(password).length > 72) {
      setError('Use at least 8 characters, including an uppercase letter and a number, up to 72 UTF-8 bytes.')
      return
    }
    if (password !== fields.get('confirmPassword')) {
      setError('Passwords do not match.')
      return
    }
    application.password = password
    application.agreed = fields.has('agreed')
    const body = new FormData()
    body.append('application', new Blob([JSON.stringify(application)], { type: 'application/json' }))
    body.append('idCard', photo)
    setBusy(true)
    setError('')
    try {
      await journeyRequest('/auth/driver-applications', { method: 'POST', body })
      setPhoto(null)
      setSubmitted(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="driver-application"><AuthFrame>
    <main className="driver-form">
      <h1><span aria-hidden="true"/> Driver Registration</h1>
      {submitted ? <div role="status">
        <h2>Application submitted</h2>
        <p>Your application is pending review. Contact the shuttle administrator for account access.</p>
      </div> : <form onSubmit={submit}>
        <label>Full Name <b>*</b>
          <span className="driver-input"><Icon name="user" size={17}/><input name="name" placeholder="e.g. Md. Rafiqul Islam" autoComplete="name" maxLength={100} required/></span>
        </label>
        <label>University Staff ID <b>*</b>
          <span className="driver-input"><Icon name="ticket" size={17}/><input name="staffId" placeholder="e.g. UIU-DRV-2024-884" pattern="[A-Za-z0-9\-]{4,50}" required/></span>
        </label>
        <label>Official Email <b>*</b><small className="driver-tag">UIU Official</small>
          <span className="driver-input"><span aria-hidden="true">@</span><input name="email" type="email" placeholder="username@uiu.ac.bd" autoComplete="email" maxLength={150} required/></span>
        </label>
        <label>Mobile Contact Number <b>*</b>
          <span className="driver-input"><strong>+880</strong><input name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="1712345678" pattern="1[3-9][0-9]{8}" maxLength={10} required/></span>
        </label>
        <p className="driver-help">Used to contact you about your application and trips.</p>
        <label className="driver-upload">
          <span><Icon name="shield" size={17}/> Campus Physical ID Verification</span>
          <input type="file" accept="image/jpeg,image/png" onChange={event => setPhoto(event.target.files[0] || null)} required/>
          <span className="driver-upload-prompt">
            <span className="driver-camera"><Icon name="camera" size={22}/></span>
            <strong>{photo?.name || 'Snap or upload photo of UIU ID Card'}</strong>
            <small>Clear front-side photo · JPG or PNG up to 2 MB</small>
          </span>
        </label>
        <label>Set Account Password <b>*</b>
          <span className="driver-input"><Icon name="shield" size={17}/><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} placeholder="Create a password" aria-describedby="driver-password-help" required/></span>
        </label>
        <p className="driver-help" id="driver-password-help">Use at least 8 characters, with an uppercase letter and a number.</p>
        <label>Confirm Password <b>*</b>
          <span className="driver-input"><Icon name="shield" size={17}/><input name="confirmPassword" type="password" autoComplete="new-password" maxLength={72} placeholder="Re-enter your password" required/></span>
        </label>
        <label>Terminal Boarding PIN (4 Digits) <b>*</b>
          <span className="driver-input"><Icon name="shield" size={17}/><input name="pin" inputMode="numeric" type="password" autoComplete="new-password" pattern="[0-9]{4}" maxLength={4} placeholder="Enter 4 digits" required/></span>
        </label>
        <p className="driver-help">The PIN is saved for future terminal setup. Driver sign-in uses your account password.</p>
        <label className="driver-agreement"><input name="agreed" type="checkbox" required/><span>I agree to the queue rules.<small>Seats are given in order, first come, first served.</small></span></label>
        {error && <p className="uiu-error" role="alert">{error}</p>}
        <button className="driver-submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit Driver Application'} <Icon name="arrowRight" size={17}/></button>
      </form>}
      <p className="driver-signin">Already registered? <Link to={login}>Sign In instead</Link></p>
    </main>
  </AuthFrame></div>
}
