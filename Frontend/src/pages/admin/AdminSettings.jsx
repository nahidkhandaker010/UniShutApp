import { useEffect, useState } from 'react'
import ShuttleSettingsForm from '../../components/ShuttleSettingsForm'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import ThemeToggle from '../../components/ThemeToggle'
import { journeyRequest } from '../../services/journeyApi'
import { readDemoUser } from '../../services/staffDemo'

const noticeKey = 'unishut-admin-notification-shortcut'
export const showAdminNotices = () => localStorage.getItem(noticeKey) !== 'off'
const actionLabels = {
  RESERVATION_CANCELLED: 'Reservation cancelled',
  DRIVER_APPLICATION_APPROVED: 'Driver application approved',
  ID_PUNCH_CONFIRMED: 'Boarding ID confirmed',
}
function Shortcut({ to, children }) {
  return <Link className="ao-secondary ao-between" to={to}>{children}<Icon name="arrowRight" size={16}/></Link>
}

export default function AdminSettings({ notices, onNoticesChange }) {
  const demo = Boolean(readDemoUser())
  const [rules, setRules] = useState(null)
  const [activity, setActivity] = useState(null)
  const [rulesError, setRulesError] = useState('')
  const [activityError, setActivityError] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    const ctrl = new AbortController()
    const options = { signal: ctrl.signal }
    journeyRequest('/admin/booking-rules', options).then(setRules).catch(err => { if (!ctrl.signal.aborted) setRulesError(err.message) })
    const refresh = () => journeyRequest('/admin/activity', options).then(rows => {
      setActivity(rows)
      setActivityError('')
    }).catch(err => { if (!ctrl.signal.aborted) setActivityError(err.message) })
    refresh()
    const timer = setInterval(refresh, 15000)
    return () => { ctrl.abort(); clearInterval(timer) }
  }, [])

  async function changePassword(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const currentPassword = fields.get('currentPassword')
    const newPassword = fields.get('newPassword')
    if (newPassword !== fields.get('confirmPassword')) {
      setFeedback({ error: true, text: 'The new passwords do not match.' })
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      await journeyRequest('/users/me/password', { method: 'PATCH', body: JSON.stringify({ currentPassword, newPassword }) })
      form.reset()
      setFeedback({ text: 'Password updated.' })
    } catch (err) { setFeedback({ error: true, text: err.message }) }
    finally { setBusy(false) }
  }

  return <div className="ao-settings">
    <h1>Settings</h1>
    <ShuttleSettingsForm/>
    <section className="ao-card ao-settings-fields">
      <h2>My Account</h2>
      <Shortcut to="/admin/profile">My profile</Shortcut>
      <Shortcut to="/admin/notifications">Notification inbox</Shortcut>
      <div className="ao-between"><strong>Appearance</strong><ThemeToggle/></div>
      <label className="ao-preference"><input type="checkbox" checked={notices} onChange={event => {
        localStorage.setItem(noticeKey, event.target.checked ? 'on' : 'off')
        onNoticesChange(event.target.checked)
      }}/> Show notification shortcut on this browser</label>
      <details><summary>Change password</summary>
        {demo ? <p>Password changes are available after regular sign-in.</p> :
          <form className="ao-settings-fields" onSubmit={changePassword}>
            <label>Current password<input className="input" name="currentPassword" type="password" autoComplete="current-password" required/></label>
            <label>New password<input className="input" name="newPassword" type="password" autoComplete="new-password" minLength={8} required/></label>
            <label>Confirm new password<input className="input" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required/></label>
            {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
            <button className="ao-primary" disabled={busy}>Update password</button>
          </form>}
      </details>
    </section>
    <section className="ao-card ao-settings-fields">
      <h2>People &amp; Access</h2>
      <Shortcut to="/admin/driver-applications">Review driver applications</Shortcut>
      <Shortcut to="/admin/users">Manage account access</Shortcut>
      {demo ? <small>Admin registration is available after regular sign-in.</small> : <Shortcut to="/admin/register">Register an admin</Shortcut>}
    </section>
    <section className="ao-card ao-settings-fields">
      <h2>Booking Rules</h2>
      <small>Current rules enforced by the booking service.</small>
      {rulesError ? <p role="alert">{rulesError}</p> : rules ? <>
        <div className="ao-between"><span>Seat hold</span><strong>{rules.holdMinutes} minutes</strong></div>
        <div className="ao-between"><span>Waitlist offer</span><strong>{rules.offerSeconds} seconds</strong></div>
        <div className="ao-between"><span>Student cancellation cutoff</span><strong>{rules.cancellationMinutes} min before departure</strong></div>
      </> : <p role="status">Loading booking rules…</p>}
    </section>
    <section className="ao-card ao-settings-fields">
      <h2>Activity Log</h2>
      <small>Latest 50 recorded actions.</small>
      {activityError && <p role="alert">{activityError}</p>}
      {!activity && !activityError && <p role="status">Loading activity…</p>}
      {activity?.length === 0 && <p>No actions recorded yet.</p>}
      {activity?.length > 0 && <ul className="ao-activity">{activity.map(entry => <li key={entry.id}>
        <strong>{actionLabels[entry.action] || entry.action}</strong>
        <small>{new Date(entry.occurredAt).toLocaleString()} · Staff #{entry.actorId} · Record #{entry.subjectId}{entry.tripId && ' · Trip #' + entry.tripId}</small>
        {entry.reason && <p>{entry.reason}</p>}
      </li>)}</ul>}
    </section>
  </div>
}
