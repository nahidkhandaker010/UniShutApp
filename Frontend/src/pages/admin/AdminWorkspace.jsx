import { readDemoUser } from '../../services/staffDemo'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import Icon from '../../components/Icon'
import StudentProfileMenu from '../../components/StudentProfileMenu'
import ThemeToggle from '../../components/ThemeToggle'
import { CampusBrand } from '../shared/LandingPage'
import { useAuth } from '../../context/AuthContext'
import Settings, { showAdminNotices } from './AdminSettings'
import './admin-operations.css'
import './fleet-student.css'

const tabs = [
  ['/admin', 'home', 'Dashboard'],
  ['/admin/buses', 'bus', 'Buses'],
  ['/admin/reservations', 'ticket', 'Bookings'],
  ['/admin/settings', 'settings', 'Settings'],
]
const settingsLinks = [
  ['/admin/settings', 'Settings'], ['/admin/profile', 'My profile'], ['/admin/notifications', 'Notifications'],
]

export function AdminSettings() {
  const { notices, setNotices } = useOutletContext()
  return <Settings notices={notices} onNoticesChange={setNotices}/>
}

export default function AdminWorkspace() {
  const { user, logout } = useAuth()
  const [menu, setMenu] = useState(false)
  const [notices, setNotices] = useState(showAdminNotices)
  const { pathname } = useLocation()
  const extra = !tabs.some(([to]) => to === pathname)
  return <div className="ao-shell sd-shell journey-shell fleet-student workspace-layout">
    <header className="ao-header sd-header"><div>
      <div className="ao-brand">
        <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Admin menu"><Icon name={menu ? 'close' : 'menu'}/></button>
        <CampusBrand to="/admin"/>
      </div>
      <nav className="workspace-desktop-nav" aria-label="Admin desktop navigation">{tabs.map(([to,icon,label])=><NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
      <div>
        {notices && <Link to="/admin/notifications" onClick={() => setMenu(false)} aria-label="Notifications"><Icon name="bell" size={20}/></Link>}
        <StudentProfileMenu user={user} profilePath="/admin/profile" onLogout={logout}/>
        <ThemeToggle compact/>
      </div>
    </div></header>
    {menu && <nav className="ao-menu" aria-label="Admin menu">
      {settingsLinks.map(([to,label]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{label}</Link>)}
      <ThemeToggle/>
    </nav>}
    <main className="ao-main" key={pathname}><>{readDemoUser() && <p className="ao-error" role="status">Admin demo · sample data · read-only</p>}<Outlet context={{ notices, setNotices }}/></></main>
    <nav className="ao-nav" aria-label="Admin navigation">
      {tabs.map(([to,icon,label]) => <NavLink key={to} to={to} end className={pathname === '/admin/live' && label === 'Buses' ? 'active' : extra && pathname !== '/admin/live' && label === 'Settings' ? 'active' : undefined}
        onClick={() => setMenu(false)}><Icon name={icon} size={21}/>{label}</NavLink>)}
    </nav>
  </div>
}
