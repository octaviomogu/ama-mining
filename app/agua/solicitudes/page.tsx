import Link from 'next/link'
import {redirect} from 'next/navigation'
import {supabaseServer} from '../../ama/lib/server'
import {statusLabel} from '../../ama/services/service-model'
import {PREFIX} from '../model'
import styles from '../water.module.css'

export const dynamic='force-dynamic'
export const metadata={title:'Mis solicitudes | AMA Water',robots:{index:false,follow:false}}
export default async function Page(){
 const configured=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
 if(!configured)return <main className={styles.shell}><section className={styles.tracker}><h1>Mis solicitudes de agua</h1><p role="alert">El entorno aún no está conectado al sistema de atención AMA.</p><Link href="/agua">← Volver a AMA Water</Link></section></main>
 const c=await supabaseServer()
 const {data:{user},error:authError}=await c.auth.getUser()
 if(authError||!user)redirect('/ama/login')
 const {data,error}=await c.from('ama_service_requests').select('id,description,status,response_note,created_at').eq('requester_id',user.id).eq('service_code','territorial').like('description',PREFIX+'%').order('created_at',{ascending:false}).limit(100)
 return <main className={styles.shell}><header className={styles.header}><Link className={styles.brand} href="/agua">AMA<span>·</span><small>WATER STUDIO</small></Link><Link href="/agua">Nueva solicitud</Link></header><section className={styles.tracker}><span className={styles.darkEyebrow}>AMA WATER</span><h1>Mis solicitudes de agua</h1><p>Consulta el estado y las respuestas de tu equipo AMA. El estado corresponde a nuestra atención profesional, no al trámite ante la DGA.</p>
 {error?<p role="alert" className={styles.notice}>No se pudieron cargar las solicitudes. Intenta nuevamente más tarde.</p>:!data?.length?<div className={styles.main}><h2>Aún no tienes solicitudes de agua</h2><p>Cuéntanos sobre tu proyecto y coordinaremos una revisión profesional.</p><Link className={styles.primary} href="/agua">Iniciar solicitud</Link></div>:data.map(r=><article className={styles.trackCard} key={r.id}><header><strong>Ref. {r.id.slice(0,8).toUpperCase()}</strong><span className={styles.trackStatus}>{statusLabel(r.status)}</span></header><p className={styles.muted}>{new Date(r.created_at).toLocaleString('es-CL',{timeZone:'America/Santiago'})}</p><p className={styles.pre}>{r.description.replace(PREFIX+'\n','')}</p>{r.response_note&&<div className={styles.response}><strong>Respuesta de AMA</strong><p className={styles.pre}>{r.response_note}</p></div>}</article>)}
 <Link href="/ama/services">Ver todas mis solicitudes y opciones de cancelación →</Link></section></main>
}
