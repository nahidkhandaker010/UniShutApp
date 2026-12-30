import { createContext, useContext, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/AuthContext'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/unishutApi'
import { CampusBrand } from '../shared/LandingPage'
import AccessibilitySettings from '../../components/AccessibilitySettings'
import DriverNotificationBell from '../../components/DriverNotificationBell'
import StudentProfileMenu from '../../components/StudentProfileMenu'
import './driver-workspace.css'

const DriverContext = createContext(null)
export const useDriver = () => useContext(DriverContext)
export const canBroadcast = trip => ['BOARDING', 'IN_PROGRESS'].includes(trip?.status)
const tabs = [
  ['/driver/trip', 'bus', 'Trip'],
  ['/driver/passengers', 'users', 'Passengers'],
]

export default function DriverWorkspace() {
  const { user, logout } = useAuth()
  const { data, error, reload } = useJourneyLoad(() => api.getDashboard('DRIVER', user.id), [user.id], 10000, true)
  const [selected, setSelected] = useState('')
  const buses = data?.buses.filter(bus => bus.driverId === user.id) || []
  const trips = (data?.trips || []).filter(trip => (trip.assignedDriverId != null ? trip.assignedDriverId === user.id : buses.some(bus => bus.id === trip.busId))
    && ['SCHEDULED', 'BOARDING', 'IN_PROGRESS'].includes(trip.status))
    .sort((a,b) => Number(canBroadcast(b)) - Number(canBroadcast(a)) || new Date(a.startTime) - new Date(b.startTime))
  const trip = trips.find(item => String(item.id) === selected) || trips[0]
  const bus = data?.buses.find(item => item.id === trip?.busId)
  const route = data?.routes.find(item => item.id === trip?.routeId)

  return <DriverContext.Provider value={{ data: data && { ...data, buses }, error, reload, trips, trip, bus, route, setSelected }}>
    <div className="sd-shell journey-shell driver-workspace workspace-layout">
      <header className="sd-header"><div>
        <CampusBrand to="/driver/trip"/>
        <nav aria-label="Driver navigation">
          {tabs.map(([to, icon, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div>
          <DriverNotificationBell/>
          <StudentProfileMenu user={user} profilePath="/driver/profile" onLogout={logout}>
            <Link to="/driver/history">Trip history</Link>
            <Link to="/driver/settings">Driver settings</Link>
          </StudentProfileMenu>
          <AccessibilitySettings/>
        </div>
      </div></header>
      <main className="sd-content dw-main">
        {error && <p className="dw-error" role="alert">{error} <button onClick={reload}>Retry</button></p>}
        <Outlet/>
      </main>
      <nav className="sd-bottom-nav dw-nav" aria-label="Driver navigation">
        {tabs.map(([to, icon, label]) => <NavLink key={to} to={to}><Icon name={icon} size={21}/>{label}</NavLink>)}
      </nav>
    </div>
  </DriverContext.Provider>
}
