'use client'
import {useActionState,useState} from 'react'
import {STAFF_NEXT,isStatus,statusLabel,STATES} from '../services/service-model'
import {updateWaterCase,type UpdateResult} from './actions'
import {PREFIX} from '../../agua/model'
import styles from './water-admin.module.css'

export type WaterCase={id:string;description:string;status:string;created_at:string;updated_at:string;response_note:string|null;contact_email:string|null}
const initial:UpdateResult={kind:'idle',message:''}
function CaseCard({item}:{item:WaterCase}){
 const [result,action,pending]=useActionState(updateWaterCase,initial)
 const available=isStatus(item.status)?STAFF_NEXT[item.status]:[]
 return <details className={styles.case} open={undefined}><summary><span><strong>Ref. {item.id.slice(0,8).toUpperCase()}</strong><small>{new Date(item.created_at).toLocaleString('es-CL',{timeZone:'America/Santiago'})}</small></span><span className={styles.status}>{statusLabel(item.status)}</span></summary><div className={styles.caseBody}><p className={styles.pre}>{item.description.replace(PREFIX+'\n','')}</p><p className={styles.muted}>Contacto de cuenta: {item.contact_email??'No disponible'}</p>
 {available.length>0?<form key={item.updated_at} action={action} className={styles.form}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="version" value={item.updated_at}/><label>Estado de atención<select aria-label="Estado de atención" name="status" defaultValue={item.status}>{available.map(s=><option value={s} key={s}>{statusLabel(s)}</option>)}</select></label><label>Respuesta visible por el cliente<textarea name="response" rows={3} maxLength={2000} defaultValue={item.response_note??''} placeholder="Indica el siguiente paso de atención o propuesta."/></label><small>No incluir notas internas, costos de proveedores ni antecedentes de terceros.</small><button className={styles.primary} disabled={pending}>{pending?'Guardando…':'Guardar respuesta'}</button></form>:item.response_note?<p className={styles.pre}>{item.response_note}</p>:null}{result.kind!=='idle'&&<p role="status">{result.message}</p>}</div></details>
}
export default function CaseQueue({items,error}:{items:WaterCase[];error:boolean}){
 const [status,setStatus]=useState('all'),[search,setSearch]=useState('')
 const filtered=items.filter(r=>(status==='all'||r.status===status)&&[r.id,r.description].some(v=>v.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es'))))
 return <section className={styles.panel} id="expedientes"><header><h2>Solicitudes de agua</h2><p>Atención profesional · últimos 100 registros</p></header>{error?<p role="alert">No fue posible cargar las solicitudes.</p>:<><div className={styles.metrics}>{[['Recibidas','received'],['En revisión','in_review'],['Respondidas','responded']].map(([label,value])=><div key={value}><span>{label}</span><strong>{items.filter(r=>r.status===value).length}</strong></div>)}</div><div className={styles.filters}><label>Estado<select aria-label="Estado" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Todos los estados</option>{STATES.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label><label>Buscar<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Referencia, comuna, objetivo"/></label></div><p className={styles.muted}>{filtered.length} solicitud(es)</p>{filtered.length?filtered.map(item=><CaseCard key={item.id} item={item}/>):<p>No hay solicitudes que coincidan.</p>}</>}</section>
}
