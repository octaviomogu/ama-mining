'use client'
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { DEFAULT_THEME, THEME_STORAGE_KEY, normalizeTheme, themeVariables, type AmaTheme } from './theme'
import './theme.css'

const ThemeContext=createContext<{mode:AmaTheme;choose:(mode:AmaTheme)=>void}>({mode:DEFAULT_THEME,choose:()=>{}})

export default function ExperienceTheme({children}:{children:ReactNode}){
 const [mode,setMode]=useState<AmaTheme>(DEFAULT_THEME)
 useEffect(()=>{
  try{setMode(normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY)))}catch{/* Private-mode storage can be unavailable. */}
  function sync(e:StorageEvent){
   if(e.key===THEME_STORAGE_KEY||e.key===null)setMode(normalizeTheme(e.newValue))
  }
  window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[])
 function choose(next:AmaTheme){
  setMode(next)
  try{window.localStorage.setItem(THEME_STORAGE_KEY,next)}catch{/* Mode remains usable for the current page. */}
 }
 return <ThemeContext.Provider value={{mode,choose}}>
  <div className="ama-shell" data-ama-theme={mode} style={themeVariables(mode) as CSSProperties}>{children}</div>
 </ThemeContext.Provider>
}

export function ThemeSwitch(){
 const {mode,choose}=useContext(ThemeContext)
 return <div className="ama-theme-switch" role="group" aria-label="Apariencia de AMA">
   <button type="button" aria-pressed={mode==='dark'} onClick={()=>choose('dark')}>AMA Dark</button>
   <button type="button" aria-pressed={mode==='light'} onClick={()=>choose('light')}>AMA Light</button>
 </div>
}
