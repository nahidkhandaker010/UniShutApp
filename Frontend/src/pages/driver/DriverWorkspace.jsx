import { readDemoUser } from '../../services/staffDemo'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import Icon from '../../components/Icon'
import { useAuth } from '../../context/AuthContext'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { api } from '../../services/unishutApi'
import { journeyApi } from '../../services/journeyApi'
import { CampusBrand } from '../shared/LandingPage'
import ThemeToggle from '../../components/ThemeToggle'
import StudentProfileMenu from '../../components/StudentProfileMenu'
import './driver-workspace.css'

const DriverContext = createContext(null)
export const useDriver = () => useContext(DriverContext)
export const canBroadcast = trip => ['BOARDING', 'IN_PROGRESS'].includes(trip?.status)
const tabs = [
  ['/driver/trip', 'bus', 'Trip'],
  ['/driver/tracking', 'location', 'GPS'],
  ['/driver/scan', 'ticket', 'Scan'],
  ['/driver/passengers', 'users', 'Passengers'],
]

export default function DriverWorkspace() {
  const { user, logout } = useAuth()
  const { data, error, reload } = useJourneyLoad(() => api.getDashboard('DRIVER', user.id), [user.id], 10000, true)
  const [selected, setSelected] = useState('')
  const [gps, setGps] = useState({ active: false })
  const watch = useRef(null)
  const generation = useRef(0)
  const sending = useRef(false)
  const buses = data?.buses.filter(bus => bus.driverId === user.id) || []
  const trips = (data?.trips || []).filter(trip => buses.some(bus => bus.id === trip.busId)
    && ['SCHEDULED', 'BOARDING', 'IN_PROGRESS'].includes(trip.status))
    .sort((a,b) => Number(canBroadcast(b)) - Number(canBroadcast(a)) || new Date(a.startTime) - new Date(b.startTime))
  const trip = trips.find(item => String(item.id) === selected) || trips[0]
  const bus = buses.find(item => item.id === trip?.busId)
  const route = data?.routes.find(item => item.id === trip?.routeId)

  function clearWatch() {
    generation.current++
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current)
    watch.current = null
    sending.current = false
  }

  function stopGps(error = '') {
    clearWatch()
    setGps(previous => ({ ...previous, active: false, error }))
  }

  useEffect(() => {
    setGps({ active: false })
    return clearWatch
  }, [trip?.id, canBroadcast(trip)])

  function startGps() {
    if (!canBroadcast(trip) || watch.current !== null) return
    if (readDemoUser()) {
      setGps({ active: true, report: { timestamp: new Date().toISOString(), latitude: 23.80, longitude: 90.44, speedKmh: 24 }, accuracy: 8 })
      return
    }
    if (!navigator.geolocation) {
      stopGps('Location is unavailable in this browser.')
      return
    }
    const token = ++generation.current
    setGps({ active: true })
    watch.current = navigator.geolocation.watchPosition(async ({ coords }) => {
      if (token !== generation.current || sending.current) return
      sending.current = true
      try {
        const report = await journeyApi.gps(trip.id, coords.latitude, coords.longitude, coords.speed == null ? null : coords.speed * 3.6)
        if (token === generation.current) setGps({ active: true, report, accuracy: coords.accuracy })
      } catch (err) {
        if (token === generation.current) stopGps(err.message)
      } finally {
        if (token === generation.current) sending.current = false
      }
    }, () => {
      if (token === generation.current) stopGps('Check browser location permission and try again.')
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 })
  }

  return <DriverContext.Provider value={{ data: data && { ...data, buses }, error, reload, trips, trip, bus, route, setSelected, gps, startGps, stopGps }}>
    <div className="sd-shell journey-shell driver-workspace">
      <header className="sd-header"><div>
        <CampusBrand to="/driver/trip"/>
        <nav aria-label="Driver navigation">
          {tabs.map(([to, icon, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div>
          <Link to="/driver/notifications" aria-label="Notifications"><Icon name="bell" size={20}/></Link>
          <StudentProfileMenu user={user} profilePath="/driver/profile" onLogout={() => { stopGps(); logout() }}>
            <Link to="/driver/history">Trip history</Link>
          </StudentProfileMenu>
          <ThemeToggle compact/>
        </div>
      </div></header>
      <main className="sd-content dw-main">
        {error && <p className="dw-error" role="alert">{error} <button onClick={reload}>Retry</button></p>}
        {readDemoUser() && <p className="dw-panel" role="status">Driver demo · sample data · read-only</p>}
        <Outlet/>
      </main>
      <nav className="sd-bottom-nav dw-nav" aria-label="Driver navigation">
        {tabs.map(([to, icon, label]) => <NavLink key={to} to={to}><Icon name={icon} size={21}/>{label}</NavLink>)}
      </nav>
    </div>
  </DriverContext.Provider>
}
