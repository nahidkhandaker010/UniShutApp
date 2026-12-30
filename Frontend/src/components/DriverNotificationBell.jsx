import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { journeyRequest } from '../services/journeyApi'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Icon from './Icon'

export default function DriverNotificationBell(){
 const {user}=useAuth(),{notify}=useToast(),[unread,setUnread]=useState(0)
 const seen=useRef(new Set()),initialized=useRef(false)
 useEffect(()=>{let active=true,timer;seen.current=new Set();initialized.current=false
 async function refresh(){try{const rows=await journeyRequest(`/notifications/user/${user.id}`);if(!active)return;setUnread(rows.filter(n=>!n.read).length);for(const n of rows){if(initialized.current&&!seen.current.has(n.id)&&!n.read)notify(`${n.title}: ${n.message}`,'info');seen.current.add(n.id)}initialized.current=true}catch{}finally{if(active)timer=setTimeout(refresh,10000)}}refresh();return()=>{active=false;clearTimeout(timer)}},[user.id,notify])
 return <Link className="dw-notification-bell" to="/driver/notifications" aria-label={`Notifications, ${unread} unread`}><Icon name="bell" size={20}/>{unread>0&&<span>{unread>9?'9+':unread}</span>}</Link>
}
