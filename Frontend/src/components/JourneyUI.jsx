import { Link } from 'react-router-dom'
import Icon from './Icon'
export function JourneyNotice({error,retry}){return error?<div className="j-error" role="alert">{error}{retry&&<button onClick={retry}>Retry</button>}</div>:null}
export function JourneyLoading(){return <div className="j-empty" role="status">Loading your journey…</div>}
export function JourneyTitle({title,description}){return <div className="j-title"><h1>{title}</h1>{description&&<p>{description}</p>}</div>}
export function JourneyEmpty({text='No trips available yet.',to='/student/trips',label='Find a trip'}){return <div className="j-empty"><Icon name="bus" size={30}/><h2>{text}</h2><Link className="j-primary" to={to}>{label}<Icon name="arrowRight" size={17}/></Link></div>}
