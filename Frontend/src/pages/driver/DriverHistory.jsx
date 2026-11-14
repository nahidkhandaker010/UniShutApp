import { JourneyTitle, JourneyLoading } from '../../components/JourneyUI'
import { journeyTime } from '../../services/journeyApi'
import { useDriver } from './DriverWorkspace'

export default function DriverHistory() {
  const { data, error, bus } = useDriver()
  const { trips = [], buses = [] } = data || {}
  const assigned = new Set(buses.map(item => item.id))
  const history = trips.filter(item => assigned.has(item.busId) && ['COMPLETED', 'CANCELLED'].includes(item.status))
    .sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
  return <div className="journey-page">
    <JourneyTitle title="Trip History" description="Past trips for your assigned shuttles."/>
    {!data && !error && <JourneyLoading/>}
    {data && !history.length && <p className="j-card">No completed or cancelled trips for your assigned shuttles.</p>}
    {history.map(item => <article className="j-card" key={item.id}>
      <h2>{item.origin} → {item.destination}</h2>
      <p>{item.busNumber || bus?.number} · {item.startTime && new Date(item.startTime).toLocaleDateString()} · {journeyTime(item.startTime)}</p>
      <span className="j-chip">{item.status}</span>
    </article>)}
  </div>
}
