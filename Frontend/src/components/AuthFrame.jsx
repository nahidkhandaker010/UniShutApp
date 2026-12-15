import shuttle from '../assets/dashboard-background.jpg'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import Icon from './Icon'
import { CampusBrand } from '../pages/shared/LandingPage'

export default function AuthFrame({ children, backTo = "/", backLabel = "Back to home", accountTo = "/login" }) {
  const [help, setHelp] = useState(false)
  return <div className="uiu-auth"><figure className="uiu-campus-scene"><img src={shuttle} alt="UIU campus shuttle outside United International University" fetchPriority="high"/><figcaption><span>UNITED INTERNATIONAL UNIVERSITY</span><strong>A better way<br/>to campus.</strong><p>Your seat. Your shuttle. Your everyday journey.</p></figcaption></figure><div className="uiu-auth-page"><header className="uiu-auth-header"><Link to={backTo} aria-label={backLabel}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 5-7 7 7 7M5 12h15"/></svg></Link><CampusBrand/><div><button type="button" aria-label="Sign-in help" onClick={()=>setHelp(!help)}><span className="uiu-help-icon">?</span></button><Link to={accountTo} className="uiu-account" aria-label="Account"><Icon name="user" size={17}/></Link></div></header>{help&&<aside className="uiu-help" role="status">Use your registered student ID or email to sign in. Driver and admin accounts are provided by the shuttle administrator. For account recovery, contact your campus shuttle administrator.</aside>}{children}</div></div>
}
