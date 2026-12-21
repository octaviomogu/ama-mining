'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Analytics } from '@vercel/analytics/next'
import { usePathname } from 'next/navigation'
import { consentKey, consentEvent, measuredURL } from './growth-policy'

type Choice='accepted'|'declined'|null
function getChoice():Choice {
 try {const choice=localStorage.getItem(consentKey);return choice==='accepted'||choice==='declined'?choice:null} catch {return null}
}
function setChoice(choice:Exclude<Choice,null>) {
 try {localStorage.setItem(consentKey,choice)} catch {return false}
 window.dispatchEvent(new Event(consentEvent))
 return true
}
function useChoice() {
 const [choice,set]=useState<Choice>(null)
 const [ready,setReady]=useState(false)
 useEffect(()=>{
  const update=()=>{set(getChoice());setReady(true)}
  update()
  window.addEventListener('storage',update)
  window.addEventListener(consentEvent,update)
  return ()=>{window.removeEventListener('storage',update);window.removeEventListener(consentEvent,update)}
 },[])
 return {choice,ready}
}
export function PrivacyPreferences() {
 const {choice,ready}=useChoice()
 const [error,setError]=useState(false)
 const select=(choice:Exclude<Choice,null>)=>setError(!setChoice(choice))
 return <div className="corp-guide-section"><h2>Preferencia de medición</h2><p aria-live="polite">{!ready?'Cargando preferencia…':choice==='accepted'?'Medición permitida en este navegador.':choice==='declined'?'Medición rechazada en este navegador.':'No se ha autorizado la medición.'}</p><div className="corp-actions"><button type="button" className="corp-btn corp-btn-gold" onClick={()=>select('accepted')}>Permitir medición</button><button type="button" className="corp-btn corp-btn-outline" onClick={()=>select('declined')}>Rechazar medición</button></div>{error&&<p role="status">No fue posible guardar la preferencia. No se enviarán nuevas visitas sin autorización guardada.</p>}</div>
}
export function GrowthAnalytics(){
 const {choice,ready}=useChoice()
 const path=usePathname()
 const [origin,setOrigin]=useState('')
 const [error,setError]=useState(false)
 useEffect(()=>setOrigin(window.location.origin),[])
 const allowed=origin&&measuredURL(origin+path)
 if(!ready||!allowed)return null
 if(choice==='accepted')return <Analytics beforeSend={event=>{
  if(getChoice()!=='accepted'||event.type!=='pageview')return null
  const clean=measuredURL(event.url)
  return clean?{...event,url:clean}:null
 }}/>
 if(choice==='declined')return null
 return <aside aria-label="Preferencia de medición" style={{position:'fixed',bottom:16,right:16,left:'auto',width:'min(420px, calc(100vw - 32px))',zIndex:6000,background:'#161b21',color:'#fff',padding:16,border:'1px solid #56606b',borderRadius:12,boxShadow:'0 6px 24px #0006'}}>
 <p style={{margin:'0 0 10px',fontSize:14}}>¿Nos permites contar visitas a las páginas públicas para mejorar AMA? No medimos tu espacio privado ni tus proyectos. <Link href="/privacidad" style={{color:'#f5c555',textDecoration:'underline'}}>Más información</Link>.</p>
 <div style={{display:'flex',flexWrap:'wrap',gap:8}}><button type="button" onClick={()=>setError(!setChoice('accepted'))} style={{background:'#f5c555',color:'#101214',padding:'8px 14px',borderRadius:6,fontWeight:600}}>Permitir</button><button type="button" onClick={()=>setError(!setChoice('declined'))} style={{border:'1px solid #aab0b6',padding:'8px 14px',borderRadius:6}}>Rechazar</button></div>
 {error&&<p role="status" style={{fontSize:12}}>No se pudo guardar la preferencia; la medición sigue desactivada.</p>}
 </aside>
}
