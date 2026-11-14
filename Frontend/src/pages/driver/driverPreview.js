import { useState } from 'react'

export const driverPreviewEnabled = import.meta.env.DEV && import.meta.env.VITE_DRIVER_PREVIEW === 'true'
export const previewDriver = { id: -1, name: 'Preview Driver', role: 'DRIVER', email: 'driver@example.invalid' }

const bus = { id: 1, driverId: previewDriver.id, number: 'Preview Shuttle 04', capacity: 28 }
const route = { id: 1, origin: 'Main Campus', destination: 'Notun Bazar', stops: ['Main Campus', 'Notun Bazar'] }
const trip = { ...route, id: 1, routeId: 1, busId: 1, status: 'BOARDING', startTime: new Date().toISOString() }
const samplePassengers = [
  { id: 1, userName: 'Sample Passenger A', serialNumber: 3, seatNumber: 'S-03', status: 'BOARDED' },
  { id: 2, userName: 'Sample Passenger B', serialNumber: 8, seatNumber: 'S-08', status: 'CONFIRMED' },
  { id: 3, userName: 'Sample Passenger C', queuePosition: 1, status: 'WAITLISTED' },
]

export function useDriverPreview() {
  const [status, setStatus] = useState(trip.status)
  const [passengers, setPassengers] = useState(samplePassengers)
  return {
    data: { buses: [bus], routes: [route], trips: [{ ...trip, status, reserved: passengers.filter(item => item.seatNumber).length }] },
    passengers,
    setStatus,
    punch: async (_, studentId) => {
      const passenger = passengers.find(item => item.status === 'CONFIRMED')
      if (studentId !== '011000008' || !passenger) throw new Error('Use preview ID 011000008 for the confirmed sample passenger.')
      setPassengers(items => items.map(item => item.id === passenger.id ? { ...item, status: 'BOARDED' } : item))
      return passenger
    },
  }
}
