import { demoEnabled, readDemoUser } from '../../services/staffDemo'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from '../../components/Icon'
import StudentProfileMenu from '../../components/StudentProfileMenu'
import ThemeToggle from '../../components/ThemeToggle'
import { useAuth } from '../../context/AuthContext'
import './admin-operations.css'

const tabs = [
  ['/admin', 'home', 'Dashboard'],
  ['/admin/routes', 'route', 'Routes'],
  ['/admin/buses', 'bus', 'Buses'],
  ['/admin/reservations', 'ticket', 'Bookings'],
  ['/admin/settings', 'settings', 'Settings'],
]
const settingsLinks = [
  ...(!demoEnabled ? [['/admin/register', 'Register an admin']] : []),
  ['/admin/trips', 'Trip schedules'], ['/admin/driver-applications', 'Driver applications'],
  ['/admin/users', 'Users'], ['/admin/live', 'Live fleet'], ['/admin/analytics', 'Analytics'],
  ['/admin/profile', 'My profile'], ['/admin/notifications', 'Notifications'],
]

export function AdminSettings() {
  return <><h1>Settings</h1><div className="ao-settings">{settingsLinks.map(([to, label]) =>
    <Link key={to} className="ao-card ao-between" to={to}>{label}<Icon name="arrowRight" size={17}/></Link>)}</div></>
}

export default function AdminWorkspace() {
  const { user, logout } = useAuth()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const extra = !tabs.some(([to]) => to === pathname)
  return <div className="ao-shell sd-shell">
    <header className="ao-header sd-header"><div>
      <div className="ao-brand">
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Admin menu"><Icon name={menu ? 'close' : 'menu'}/></button>
        <Link to="/admin" onClick={() => setMenu(false)}>uniShut <small>ADMIN</small></Link>
      </div>
      <div>
        <Link to="/admin/notifications" onClick={() => setMenu(false)} aria-label="Notifications"><Icon name="bell" size={20}/></Link>
        <StudentProfileMenu user={user} profilePath="/admin/profile" onLogout={logout}/>
      </div>
    </div></header>
    {menu && <nav className="ao-menu" aria-label="Admin menu">
      {settingsLinks.map(([to,label]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{label}</Link>)}
      <ThemeToggle/>
    </nav>}
    <main className="ao-main" key={pathname}><>{readDemoUser() && <p className="ao-error" role="status">Admin demo · sample data · read-only</p>}<Outlet/></></main>
    <nav className="ao-nav" aria-label="Admin navigation">
      {tabs.map(([to,icon,label]) => <NavLink key={to} to={to} end className={extra && label === 'Settings' ? 'active' : undefined}
        onClick={() => setMenu(false)}><Icon name={icon} size={21}/>{label}</NavLink>)}
    </nav>
  </div>
}
