import { api as request } from './api'
export async function journeyRequest(path, options={}) {
  const response=await request(path,options)
  const text=await response.text();let data
  try{data=text?JSON.parse(text):null}catch{data=null}
  if(!response.ok)throw new Error(data?.message||'Unable to complete this action. Please try again.')
  return data
}
const json=(method,body)=>({method,body:JSON.stringify(body)})
export const journeyApi={
 seats:id=>journeyRequest(`/journeys/seats/${id}`),
 hold:(tripId,seat)=>journeyRequest('/journeys/hold',json('POST',{tripId:Number(tripId),seat})),
 confirm:id=>journeyRequest(`/journeys/${id}/confirm`,{method:'POST'}),
 cancel:id=>journeyRequest(`/journeys/${id}`,{method:'DELETE'}),
 detail:id=>journeyRequest(`/journeys/${id}`),
 alerts:(id,enabled)=>journeyRequest(`/journeys/${id}/alerts`,json('PATCH',{enabled})),
 sharing:(id,enabled)=>journeyRequest(`/journeys/${id}/sharing`,json('PATCH',{enabled})),
 location:(id,latitude,longitude)=>journeyRequest(`/journeys/${id}/location`,json('POST',{latitude,longitude})),
 passengers:id=>journeyRequest(`/journeys/trips/${id}/passenger-locations`),
 state:(id,status)=>journeyRequest(`/journeys/trips/${id}/state`,json('PATCH',{status})),
 gps:(id,latitude,longitude,speedKmh,signal)=>journeyRequest(`/journeys/trips/${id}/gps`,{...json('POST',{latitude,longitude,speedKmh}),signal}),
 punch:(tripId,studentId)=>journeyRequest('/journeys/id-punch',json('POST',{tripId:Number(tripId),studentId})),
}
export const journeyTime=value=>value?new Date(value).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}):'—'
export const reservationPath=r=>`/student/reservations/${r.id}/${r.status==='BOARDED'?'status':r.status==='WAITLISTED'||r.status==='OFFERED'?'waitlist':r.status==='HELD'?'queue':'pass'}`
