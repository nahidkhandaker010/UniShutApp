import { useCallback, useEffect, useState } from 'react'
export default function useJourneyLoad(loader, dependencies=[], interval=5000,keepPrevious=false){
 const [data,setData]=useState(null),[error,setError]=useState(''),[revision,setRevision]=useState(0)
 const reload=useCallback(()=>setRevision(n=>n+1),[])
 useEffect(()=>{let alive=true,timer;if(!keepPrevious)setData(null);setError('');async function load(){try{const result=await loader();if(alive){setData(result);setError('')}}catch(e){if(alive)setError(e.message)}finally{if(alive&&interval)timer=setTimeout(load,interval)}}load();return()=>{alive=false;clearTimeout(timer)}},[...dependencies,revision])
 return {data,error,reload}
}
