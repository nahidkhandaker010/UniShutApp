import IdPunchPanel from '../../components/IdPunchPanel'
import { canBroadcast, useDriver } from './DriverWorkspace'

export default function DriverScan() {
  const { trip, reload, preview } = useDriver()
  return <section className="dw-screen">
    <h1>ID Card Scan</h1>
    {preview && <p>Sample student ID: 011000008</p>}
    {canBroadcast(trip) ? <IdPunchPanel key={trip.id} tripId={trip.id} onPunched={reload} punchCard={preview?.punch}/>
      : <p className="dw-panel">Open boarding in Trip Control before confirming a campus ID card.</p>}
  </section>
}
