'use client'
import {useState} from 'react'
import type {GeneratedProject} from '../../lib/ama-core'
import {isDesignerProject} from '../../lib/claim-designer/design'
import {buildInitialDraft,type DraftFields} from '../../lib/claim-designer/draft'
const initial:DraftFields={court:'',applicant:'',nationality:'',address:'',profession:'',marital:'',representative:'',province:'',place:'',priorRight:''}
const labels:Record<keyof DraftFields,string>={court:'Juzgado competente',applicant:'Nombre o razón social',nationality:'Nacionalidad',address:'Domicilio',profession:'Profesión u oficio (si procede)',marital:'Estado civil (si procede)',representative:'Representación / personería (si procede)',province:'Provincia',place:'Lugar o asiento minero',priorRight:'Derecho de exploración previo, si corresponde'}
function DraftSession({generated}:{generated:GeneratedProject}){
 const p=generated.project
 const exploration=p.classification?.mode==='exploration'
 const [fields,setFields]=useState<DraftFields>({...initial,court:p.metadata.court,applicant:p.metadata.owner,place:p.metadata.commune})
 const [error,setError]=useState('')
 function download(){
  try{
   const body=buildInitialDraft(p,fields)
   const url=URL.createObjectURL(new Blob(['\ufeff',body],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a');a.href=url
   a.download=(p.metadata.name.replace(/[^a-zA-Z0-9_-]+/g,'_')||'proyecto')+'_BORRADOR_'+(exploration?'PEDIMENTO':'MANIFESTACION')+'.txt'
   a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setError('')
  }catch(e){setError(e instanceof Error?e.message:'No se pudo preparar el borrador.')}
 }
 return <section className="my-5 space-y-3 rounded-xl border border-amber-400/50 bg-[#121212] p-4">
  <h2 className="text-lg font-bold text-amber-400">Borrador de {exploration?'pedimento':'manifestación'}</h2>
  <p className="text-sm text-zinc-300">Complete los antecedentes que conozca. Los demás quedarán identificados como pendientes en un archivo de texto editable. Los datos escritos aquí permanecen en esta sesión y no se guardan automáticamente.</p>
  <details><summary className="cursor-pointer font-semibold text-sm">Datos jurídicos del solicitante y territorio</summary>
   <div className="mt-3 grid gap-3 sm:grid-cols-2">
    {(Object.keys(labels) as (keyof DraftFields)[]).filter(k=>!exploration||k!=='priorRight').map(k=><label key={k} className="block text-sm">{labels[k]}<input value={fields[k]} maxLength={250} onChange={e=>setFields(old=>({...old,[k]:e.target.value}))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2"/></label>)}
   </div>
  </details>
  <button type="button" onClick={download} className="rounded-lg bg-amber-400 px-4 py-3 font-bold text-black">Descargar borrador editable (.txt)</button>
  <p className="text-xs text-zinc-400">No se envía al tribunal. El profesional debe revisar la referencia geodésica, antecedentes, disponibilidad y contenido del escrito antes de presentarlo.</p>
  {error&&<p role="alert" className="text-sm text-red-400">{error}</p>}
 </section>
}
export default function ClaimDraftPanel({generated,current}:{generated:GeneratedProject|null;current:boolean}){
 if(!generated||!current||!isDesignerProject(generated.project))return null
 return <DraftSession key={generated.id} generated={generated}/>
}
