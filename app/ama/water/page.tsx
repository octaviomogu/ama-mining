import Link from 'next/link'
import {redirect} from 'next/navigation'
import {waterStaff} from './access'
import {PREFIX} from '../../agua/model'
import WaterAnalyst from './WaterAnalyst'
import WaterWorkspace from './WaterWorkspace'
import CaseQueue from './CaseQueue'
import styles from './water-admin.module.css'
export const dynamic='force-dynamic'
export const metadata={title:'Centro de operaciones hídricas AMA',robots:{index:false,follow:false}}
export default async function Page(){
 const auth=await waterStaff()
 if(auth.kind==='anonymous')redirect('/ama/login')
  console.info('[AMA WATER AUTH]', auth.kind)
 if(auth.kind==='forbidden')return <section className={styles.shell}><h1>Centro profesional AMA Water</h1><p role="alert">La cuenta no tiene acceso profesional o fallo la comprobacion de permisos.</p><Link href="/ama/services/manage">Comprobar bandeja general AMA</Link></section>
 if(auth.kind!=='staff')return <section className={styles.shell}><p role="alert">Centro hídrico temporalmente no disponible. Verifique la conexión con el sistema de atención AMA.</p><Link href="/agua">← Portal del cliente</Link></section>
 const {data:requests,error:requestsError}=await auth.client.from('ama_service_requests').select('id,description,status,created_at,updated_at,response_note,contact_email').eq('service_code','territorial').like('description',PREFIX+'%').order('created_at',{ascending:false}).limit(100)
 return <section className={styles.shell}><header className={styles.header}><div><p className={styles.eyebrow}>AMA WATER / EQUIPO AUTORIZADO</p><h1>Centro de operaciones hídricas</h1><p>Revisión territorial y gestión de solicitudes. La coordinación de especialistas queda a cargo de AMA.</p></div><nav><Link href="/agua">Portal del cliente</Link></nav></header><WaterWorkspace analyst={<WaterAnalyst/>} cases={<CaseQueue items={requests??[]} error={!!requestsError}/>}/><section className={styles.panel}><h2>Coordinación profesional</h2><p>AMA define el alcance, valida la evaluación, cotiza y gestiona cada trabajo. En esta versión, la subcontratación es manual y no comparte datos automáticamente.</p><ol className={styles.process}><li>Revisar solicitud</li><li>Evaluar antecedentes</li><li>Definir alcance</li><li>Responder al cliente</li></ol><Link href="/ama/services/manage">Bandeja general de AMA →</Link></section></section>
}
