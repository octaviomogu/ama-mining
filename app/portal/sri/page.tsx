import type {Metadata} from 'next'
import {portalAccess} from './server'
import Login from './Login'
import Portal from './Portal'
import type {Asset,Document} from './model'
import ui from './portal.module.css'

export const dynamic='force-dynamic'
export const metadata:Metadata={title:'Portal privado AMA',robots:{index:false,follow:false,googleBot:{index:false,follow:false}},referrer:'no-referrer'}
export default async function Page(){
 const access=await portalAccess()
 if(!access)return <Login/>
 const {client,portal,role}=access
 const [assets,documents]=await Promise.all([
  client.from('ama_client_assets').select('id,asset_key,name,region,judicial_role,generation,extension_year,study_year,sample_year,pit_year,consolidation_year,study,sampling,pits,consolidation,extension,province,commune,court,national_role,hectares,coordinates,datum,zone,judgement_date,expiry_date,notes').eq('client_id',portal.id).order('asset_key').limit(1000),
  client.from('ama_client_documents').select('id,asset_id,title,category,created_at').eq('client_id',portal.id).order('created_at',{ascending:false}).limit(500)
 ])
 if(assets.error||documents.error)return <main className={ui.login}><div className={ui.loginCard}><h1>Portal temporalmente no disponible</h1><p>Contacta al equipo AMA. No se muestran datos incompletos.</p></div></main>
 return <Portal name={portal.name} assets={(assets.data??[]) as Asset[]} documents={(documents.data??[]) as Document[]} role={role}/>
}
