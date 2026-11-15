export const demoEnabled = import.meta.env.DEV && import.meta.env.VITE_STAFF_DEMO !== 'false'
const sessionKey = 'unishut-staff-demo'

const users = [
  { id: 901, name: 'Demo Admin', email: 'admin@example.invalid', role: 'ADMIN' },
  { id: 902, name: 'Demo Driver', email: 'driver@example.invalid', role: 'DRIVER' },
  { id: 903, name: 'Sample Student', universityId: '011000003', role: 'STUDENT' },
  { id: 904, name: 'Sample Passenger', universityId: '011000004', role: 'STUDENT' },
]

export function readDemoUser() {
  if (!demoEnabled) return null
  const role = sessionStorage.getItem(sessionKey)
  return ['ADMIN', 'DRIVER'].includes(role) ? users.find(user => user.role === role) : null
}

export function startDemo(role) {
  if (!demoEnabled || !['ADMIN', 'DRIVER'].includes(role)) return null
  sessionStorage.setItem(sessionKey, role)
  return readDemoUser()
}

export function stopDemo() {
  sessionStorage.removeItem(sessionKey)
}

export function demoResponse(endpoint, options, user) {
  const method = (options.method || 'GET').toUpperCase()
  if (method !== 'GET') {
    return Response.json({ message: 'Demo mode is read-only. Changes are available after regular sign-in.' }, { status: 403 })
  }
  const route = { id: 911, name: 'Campus Express', origin: 'Main Campus', destination: 'Notun Bazar', stops: ['Main Campus', 'Kuril', 'Notun Bazar'], distanceKm: 8.2 }
  const buses = [
    { id: 921, number: 'Demo Shuttle 04', plate: 'DEMO-04', capacity: 28, status: 'ACTIVE', driverId: 902, driverName: 'Demo Driver' },
    { id: 922, number: 'Demo Shuttle 08', plate: 'DEMO-08', capacity: 30, status: 'MAINTENANCE' },
  ]
  const trip = { id: 931, routeId: 911, busId: 921, busNumber: buses[0].number, routeName: route.name,
    origin: route.origin, destination: route.destination, status: 'BOARDING', reserved: 2, waitlisted: 1, etaMin: 6,
    startTime: new Date(Date.now() + 15 * 60_000).toISOString() }
  const booked = new Date(Date.now() - 20 * 60_000).toISOString()
  const reservations = [
    { id: 941, userId: 903, userName: 'Sample Student', status: 'BOARDED', seatNumber: 'S-03', serialNumber: 3, boardedAt: booked },
    { id: 942, userId: 904, userName: 'Sample Passenger', status: 'CONFIRMED', seatNumber: 'S-08', serialNumber: 8 },
    { id: 943, userId: 903, userName: 'Sample Standby', status: 'WAITLISTED', queuePosition: 1 },
  ].map(item => ({ ...item, tripId: trip.id, routeName: route.name, busNumber: trip.busNumber, issuedAt: booked }))
  const feeds = {
    '/buses': buses,
    '/routes': [route],
    '/trips': [trip, { ...trip, id: 932, status: 'COMPLETED', startTime: new Date(Date.now() - 86400_000).toISOString() }],
    '/users/me': user,
    '/users': users.map(user => ({ ...user, enabled: true })),
    '/reservations': reservations,
    ['/reservations/trip/' + trip.id]: reservations,
    ['/locations/trip/' + trip.id]: { latitude: 23.80, longitude: 90.44, speedKmh: 24, timestamp: new Date().toISOString() },
    ['/notifications/user/' + user.id]: [{ id: 951, title: 'Demo shift', message: 'Sample shuttle is open for boarding.', read: true }],
    '/admin/driver-applications': [],
    '/admin/booking-rules': { holdMinutes: 5, offerSeconds: 60, cancellationMinutes: 3 },
    '/admin/activity': [{ id: 961, actorId: 902, action: 'ID_PUNCH_CONFIRMED', subjectId: 941, tripId: trip.id, occurredAt: booked }],
  }
  const payload = feeds[endpoint]
  return payload === undefined ? Response.json({ message: 'This data is unavailable in demo mode.' }, { status: 404 }) : Response.json(payload)
}
