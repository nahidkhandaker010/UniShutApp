import { useState } from 'react'
import useJourneyLoad from '../../hooks/useJourneyLoad'
import { journeyRequest } from '../../services/journeyApi'
import { useAuth } from '../../context/AuthContext'
import { JourneyTitle,JourneyNotice,JourneyLoading } from '../../components/JourneyUI'
export default function StudentNotifications(){const {user}=useAuth();const [actionError,setActionError]=useState('');const {data,error,reload}=useJourneyLoad(()=>journeyRequest(`/notifications/user/${user.id}`),[user.id]);async function read(id){try{await journeyRequest(`/notifications/${user.id}/${id}/read`,{method:'PATCH'});reload()}catch(e){setActionError(e.message)}}return <div className="journey-page"><JourneyTitle title="Notifications"/><JourneyNotice error={error||actionError} retry={reload}/>{!data&&!error?<JourneyLoading/>:data&&!data.length?<div className="j-card">You’re all caught up. Seat offers and boarding updates will appear here.</div>:data?.map(n=><article className="j-card" key={n.id}><h2>{n.title}</h2><p>{n.message}</p>{!n.read&&<button className="j-secondary" onClick={()=>read(n.id)}>Mark as read</button>}</article>)}</div>}
