import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { journeyRequest } from '../../services/journeyApi'
import AuthFrame from '../../components/AuthFrame'
import Icon from '../../components/Icon'
import '../auth/driver-application.css'

export default function AdminRegistration({ requiresSignIn = false, signedIn = false }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (requiresSignIn) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const password = fields.get('password')
    setError('')
    setCreated('')
    if (password !== fields.get('confirmPassword')) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const account = await journeyRequest('/admin/accounts', {
        method: 'POST',
        body: JSON.stringify({ name: fields.get('name').trim(), email: fields.get('email').trim(), password }),
      })
      setCreated(account.email)
      form.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="driver-application">
    <AuthFrame backTo={requiresSignIn ? "/login?role=ADMIN" : "/admin/settings"}
      backLabel={requiresSignIn ? "Back to Admin sign in" : "Back to Admin settings"}
      accountTo={requiresSignIn ? "/login?role=ADMIN" : "/admin/profile"}>
      <main className="driver-form" aria-labelledby="admin-registration-title">
        <h1 id="admin-registration-title"><span aria-hidden="true"/> Admin Registration</h1>
        {created ? <div>
          <p role="status">Admin account created for {created}.</p>
          <button className="driver-submit" type="button" onClick={() => {
            logout()
            navigate('/login?role=ADMIN', { replace: true, state: { registeredEmail: created } })
          }}>Sign in as new Admin <Icon name="arrowRight" size={17}/></button>
        </div> : <form onSubmit={submit}>
          <fieldset className="admin-account-fields" disabled={requiresSignIn}>
            <legend>New Admin account</legend>
          <label>Admin Full Name <b>*</b>
            <span className="driver-input"><Icon name="user" size={17}/><input name="name" placeholder="Enter the administrator’s full name" autoComplete="name" maxLength={100} required/></span>
          </label>
          <label>Admin Email <b>*</b>
            <span className="driver-input"><span aria-hidden="true">@</span><input name="email" type="email" placeholder="e.g. shuttle.admin@uiu.ac.bd" autoComplete="off" maxLength={150} required/></span>
          </label>
          <label>Set Admin Password <b>*</b>
            <span className="driver-input"><Icon name="shield" size={17}/><input name="password" type="password" placeholder="Create a password for the new Admin" autoComplete="new-password" minLength={8} maxLength={72} aria-describedby="admin-password-help" required/></span>
          </label>
          <p className="driver-help" id="admin-password-help">Use at least 8 characters, including an uppercase letter and a number.</p>
          <label>Confirm Admin Password <b>*</b>
            <span className="driver-input"><Icon name="shield" size={17}/><input name="confirmPassword" type="password" placeholder="Re-enter the new Admin password" autoComplete="new-password" minLength={8} maxLength={72} required/></span>
          </label>
          {error && <p className="uiu-error" role="alert">{error}</p>}
          <button className="driver-submit" disabled={busy}>{busy ? 'Creating…' : 'Create Admin Account'} <Icon name="arrowRight" size={17}/></button>
          </fieldset>
        </form>}
        {requiresSignIn && <p className="driver-signin">
          <Link to="/login?role=ADMIN" state={{ from: '/admin/register' }} onClick={signedIn ? logout : undefined}>
            Sign in as Admin to create an account
          </Link>
        </p>}
      </main>
    </AuthFrame>
  </div>
}
