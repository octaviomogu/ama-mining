'use client';
import { createBrowserClient } from '@supabase/ssr';
import { useState } from 'react';
export default function Login(){
 const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 async function login(){setBusy(true);setError('');try{
 const client=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/ama/auth/callback'}});
 if(error) throw error;
 }catch{setError('No se pudo iniciar el acceso. Intente nuevamente.');setBusy(false);}}
 return <section className="mx-auto mt-16 max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-8"><p className="text-amber-400">AMA IDENTITY</p><h1 className="my-4 text-3xl font-bold">Bienvenido a AMA Studio</h1><p className="mb-6 text-neutral-300">Accede a tu espacio de trabajo privado.</p><button disabled={busy} onClick={login} className="w-full rounded-lg bg-white p-3 font-semibold text-black disabled:opacity-50">{busy?'Conectando...':'Continuar con Google'}</button>{error&&<p role="alert" className="mt-4 text-red-300">{error}</p>}<p className="mt-6 text-sm text-neutral-400">Entorno de pruebas. No ingrese datos reales de clientes.</p></section>;
}