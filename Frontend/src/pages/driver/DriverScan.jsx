import IdPunchPanel from '../../components/IdPunchPanel'
import { canBroadcast, useDriver } from './DriverWorkspace'

export default function DriverScan() {
  const { trip, reload } = useDriver()
  return <section className="dw-screen">
    <h1>ID Card Scan</h1>
    {canBroadcast(trip) ? <IdPunchPanel key={trip.id} tripId={trip.id} onPunched={reload}/>
      : <p className="dw-panel">Open boarding in Trip Control before confirming a campus ID card.</p>}
  </section>
}
