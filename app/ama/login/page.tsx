'use client'
import { createBrowserClient } from '@supabase/ssr'
import Link from 'next/link'
import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { ROUTES } from '../experience/navigation'

export default function Login(){
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 async function login(){
  setBusy(true);setError('')
  try{
   const client=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
   const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/ama/auth/callback'}})
   if(error)throw error
  }catch{setError('No se pudo iniciar el acceso. Intenta nuevamente.');setBusy(false)}
 }
 return <section className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-zinc-800 bg-[#111315] lg:grid-cols-2">
  <div className="flex flex-col justify-center gap-5 p-7 sm:p-12">
   <Link href={ROUTES.landing} className="w-fit text-sm text-amber-300 underline underline-offset-4">Volver a Studio</Link>
   <h1 className="text-4xl font-bold tracking-tight">Tu espacio de trabajo.</h1>
   <p className="text-lg leading-relaxed text-zinc-300">Ingresa para guardar proyectos, consultar tu espacio y solicitar servicios profesionales.</p>
   <button type="button" disabled={busy} onClick={login} className="ama-google min-h-14 w-full rounded-xl px-5 py-3 text-lg font-bold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400">{busy?'Conectando con Google…':'Continuar con Google'}</button>
   {error&&<p role="alert" className="text-red-300">{error}</p>}
   <Link href={ROUTES.tools} className="rounded-lg border border-zinc-700 px-4 py-3 text-center font-medium text-zinc-200 hover:border-amber-400">Explorar herramientas sin cuenta</Link>
   <p className="text-sm text-zinc-400">Entorno de pruebas. No ingrese datos reales de clientes.</p>
  </div>
  <div className="flex flex-col justify-center gap-4 border-t border-zinc-800 bg-[#191b1e] p-7 sm:p-12 lg:border-l lg:border-t-0">
    <ShieldCheck size={38} className="text-amber-400"/>
    <h2 className="text-2xl font-bold">Tu trabajo, bajo tu control.</h2>
    <p className="leading-relaxed text-zinc-300">Tus proyectos personales se mantienen separados de otros usuarios. Los proyectos de una organización son visibles según sus permisos.</p>
    <p className="text-sm text-zinc-300">Solicitar asistencia no comparte automáticamente coordenadas ni archivos del proyecto.</p>
  </div>
 </section>
}
