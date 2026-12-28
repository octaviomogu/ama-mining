'use server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {codeAccess,portalClient,portalAccess} from './server'
export type Result={message:string}
export async function login(_previous:Result,form:FormData):Promise<Result>{
 const code=form.get('code')
 let ok=false
 try{if(typeof code==='string')ok=await codeAccess(code.trim())}catch{/* fail closed */}
 if(!ok)return {message:'Clave no válida o acceso vencido. Solicita una nueva clave a AMA.'}
 redirect('/portal/sri')
}
export async function logout(){
 const client=await portalClient()
 await client.auth.signOut({scope:'local'})
 redirect('/')
}
export async function saveStage(_previous:Result,form:FormData):Promise<Result>{
 const access=await portalAccess()
 if(!access||access.role==='viewer')return {message:'Acceso restringido.'}
 const val=(k:string)=>{const x=form.get(k);return typeof x==='string'?x:''}
 const id=val('id'),stage=val('stage'),state=val('state'),notes=val('notes')
 if(!/^[0-9a-f-]{36}$/i.test(id)||notes.length>2000)return {message:'Datos inválidos.'}
 const {data,error}=await access.client.rpc('ama_client_update_stage',{p_asset:id,p_stage:stage,p_state:state,p_notes:notes})
 if(error||!data)return {message:'No fue posible guardar.'}
 revalidatePath('/portal/sri')
 return {message:'Actualización guardada.'}
}
