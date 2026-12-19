"use client";
import { useEffect, useState } from 'react';
import { cloudIntent } from '../../ama/experience/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { parseProject, type MiningProject } from '../lib/project-engine';

type Row = {id:string; name:string; updated_at:string; owner_id:string; organization_id:string|null};
type Props = {canSave:boolean; onSave:()=>MiningProject; onOpen:(p:MiningProject)=>void};
function client(){return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);}
export default function CloudProjectManager({canSave,onSave,onOpen}:Props){
 const [rows,setRows]=useState<Row[]>([]),[uid,setUid]=useState(''),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [orgs,setOrgs]=useState<{id:string;name:string}[]>([]),[org,setOrg]=useState('');
 async function run(task:(c:ReturnType<typeof client>,id:string)=>Promise<void>){
  setBusy(true);setMessage('');try{const c=client();const {data:{user},error}=await c.auth.getUser();if(error||!user){setUid('');setRows([]);setOrgs([]);setSelected('');throw new Error('Inicie sesion en AMA para usar la nube.');}setUid(user.id);await task(c,user.id);}catch(e){setMessage(e instanceof Error?e.message:'Operacion no completada.');}finally{setBusy(false);}
 }
 async function refresh(c:ReturnType<typeof client>){const [p,o]=await Promise.all([c.from('ama_projects').select('id,name,updated_at,owner_id,organization_id').order('updated_at',{ascending:false}).limit(100),c.from('ama_organizations').select('id,name').order('name').limit(100)]);if(p.error||o.error)throw new Error('No se pudo consultar el espacio de trabajo.');setRows(p.data??[]);setOrgs(o.data??[]);}
 function payload(){const p=parseProject(JSON.stringify(onSave()));if(!p.metadata.name.trim()||p.metadata.name.length>200)throw new Error('Nombre de proyecto invalido.');if(new TextEncoder().encode(JSON.stringify(p)).length>4500000)throw new Error('Proyecto demasiado grande.');return p;}
 // A dashboard link selects metadata only. It never opens or overwrites the current project.
 useEffect(()=>{
  const intent=cloudIntent(window.location.search);
  if(!intent.open)return;
  let disposed=false;
  setBusy(true);setMessage('');
  void (async()=>{
   try{
    const c=client();
    const {data:{user},error}=await c.auth.getUser();
    if(error||!user)throw new Error('Inicie sesión para consultar la nube.');
    const [p,o]=await Promise.all([
      c.from('ama_projects').select('id,name,updated_at,owner_id,organization_id').order('updated_at',{ascending:false}).limit(100),
      c.from('ama_organizations').select('id,name').order('name').limit(100)
    ]);
    if(p.error||o.error)throw new Error('No se pudo consultar el espacio de trabajo.');
    if(disposed)return;
    const available:Row[]=p.data??[];
    setUid(user.id);setRows(available);setOrgs(o.data??[]);
    const visible=available.find(r=>r.id===intent.id);
    setSelected(visible?.id??'');
    setMessage(visible?'Proyecto seleccionado. Presione Abrir desde nube para recuperarlo.':intent.id?'El proyecto no está disponible en su espacio.':'Seleccione el proyecto que desea recuperar.');
   }catch(e){
    if(!disposed){setUid('');setRows([]);setOrgs([]);setSelected('');setMessage(e instanceof Error?e.message:'No se pudo consultar la nube.');}
   }finally{if(!disposed)setBusy(false);}
  })();
  return ()=>{disposed=true;};
 },[]);
 const row=rows.find(r=>r.id===selected);
 return <section id="ama-cloud" className="mt-5 scroll-mt-36 rounded-xl border border-zinc-700 p-4 space-y-3"><h3 className="font-bold text-amber-400">AMA CLOUD / Proyectos privados</h3><p className="text-sm text-zinc-400">Entorno de pruebas. Use datos ficticios. Los proyectos de empresa son visibles para sus miembros.</p><a href="/ama/login" target="_blank" rel="noopener noreferrer" className="underline text-sm">Acceder a AMA en otra pestana</a><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>run(async c=>{await refresh(c);setMessage('Espacio actualizado.');})} className="border rounded px-3 py-2">Consultar nube</button><select aria-label="Destino de nueva copia" value={org} onChange={e=>setOrg(e.target.value)} className="bg-zinc-900 border rounded p-2"><option value="">Personal privado</option>{orgs.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select><button type="button" disabled={busy||!canSave} className="bg-amber-400 text-black rounded px-3 py-2 disabled:opacity-40" onClick={()=>run(async c=>{const p=payload();if(org&&!window.confirm('Compartir copia con los miembros de esta organizacion?'))return;const {data,error}=await c.from('ama_projects').insert({name:p.metadata.name,payload:p,organization_id:org||null}).select('id').single();if(error)throw new Error('No se pudo guardar la copia.');setSelected(data.id);setMessage('Copia guardada en la nube.');await refresh(c);})}>Guardar copia en nube</button></div>
 <select aria-label="Proyecto en nube" value={selected} onChange={e=>setSelected(e.target.value)} className="w-full bg-zinc-900 border rounded p-2"><option value="">Seleccione un proyecto guardado</option>{rows.map(r=><option key={r.id} value={r.id}>{r.name} | {r.organization_id?'Empresa':'Personal'} | {new Date(r.updated_at).toLocaleString()}</option>)}</select>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={busy||!row} className="border rounded px-3 py-2 disabled:opacity-40" onClick={()=>run(async c=>{if(!row)return;const {data,error}=await c.from('ama_projects').select('payload').eq('id',row.id).single();if(error)throw new Error('No se pudo abrir el proyecto.');const p=parseProject(JSON.stringify(data.payload));if(window.confirm('Reemplazar el trabajo actual por este proyecto?')){onOpen(p);setMessage('Proyecto recuperado.');}})}>Abrir desde nube</button><button type="button" disabled={busy||!canSave||!row||row.owner_id!==uid} className="border rounded px-3 py-2 disabled:opacity-40" onClick={()=>run(async(c,id)=>{if(!row||row.owner_id!==id)return;const p=payload();if(!window.confirm('Sobrescribir el proyecto '+row.name+' con el trabajo actual?'))return;const {data,error}=await c.from('ama_projects').update({name:p.metadata.name,payload:p}).eq('id',row.id).eq('updated_at',row.updated_at).select('id').maybeSingle();if(error||!data)throw new Error('No se actualizo: permisos o version modificada. Consulte nuevamente.');setMessage('Proyecto actualizado.');await refresh(c);})}>Actualizar seleccionado</button></div><p role="status" className="text-sm">{busy?'Procesando...':message}</p></section>;
}
