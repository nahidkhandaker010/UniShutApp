import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export const extensionKey = id => `unishut.driver-extension.${id}`
export function readExtension(id) { try { return localStorage.getItem(extensionKey(id)) === '5' ? 5 : 2 } catch { return 2 } }
export default function DriverSettings() {
 const {user}=useAuth()
 const [minutes,setMinutes]=useState(()=>readExtension(user.id)),[message,setMessage]=useState('')
 return <section className="dw-screen"><h1>Driver Settings</h1><div className="dw-panel"><h2>Boarding grace period</h2><p className="dw-muted">Choose the extra time to offer a late passenger when RFID integration is available.</p><label className="dw-select">Extension duration<select value={minutes} onChange={e=>{const value=Number(e.target.value);setMinutes(value);try{localStorage.setItem(extensionKey(user.id),String(value));setMessage('Preference saved on this device.')}catch{setMessage('Could not save this preference.')}}}><option value={2}>2 minutes</option><option value={5}>5 minutes</option></select></label><p role="status" className="dw-muted">{message}</p><p className="dw-hardware-note">RFID integration pending. Extensions are disabled and do not change reservation deadlines.</p></div></section>
}
