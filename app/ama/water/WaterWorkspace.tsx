'use client'
import {useEffect,useState,type ReactNode} from 'react'
import desk from './professional.module.css'
export default function WaterWorkspace({analyst,cases}:{analyst:ReactNode;cases:ReactNode}){
 const [mode,setMode]=useState<'territorio'|'expedientes'>('territorio')
 useEffect(()=>{
  function sync(){setMode(window.location.hash==='#expedientes'?'expedientes':'territorio')}
  sync();window.addEventListener('hashchange',sync)
  return()=>window.removeEventListener('hashchange',sync)
 },[])
 function choose(next:'territorio'|'expedientes'){setMode(next);window.history.replaceState(null,'','#'+next)}
 return <div className={desk.workspace}>
  <nav className={desk.topTabs} aria-label="Centro profesional AMA Water">
   <button type="button" aria-pressed={mode==='territorio'} onClick={()=>choose('territorio')}>Visor técnico</button>
   <button type="button" aria-pressed={mode==='expedientes'} onClick={()=>choose('expedientes')}>Solicitudes</button>
  </nav>
  <div id="territorio" hidden={mode!=='territorio'} className={desk.mode}>{analyst}</div>
  <div hidden={mode!=='expedientes'} className={desk.mode}>{cases}</div>
 </div>
}
