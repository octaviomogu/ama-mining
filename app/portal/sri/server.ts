import 'server-only'
import {createServerClient} from '@supabase/ssr'
import {cookies} from 'next/headers'
import {supabaseServer} from '../../ama/lib/server'

export async function portalClient(){
 const jar=await cookies()
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  cookieOptions:{name:'ama-sri-session',path:'/portal/sri',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'},
  cookies:{getAll:()=>jar.getAll().filter(x=>x.name==='ama-sri-session'||x.name.startsWith('ama-sri-session.')),setAll(items){try{for(const {name,value,options} of items)jar.set(name,value,{...options,path:'/portal/sri',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'})}catch{/* read-only server component */}}}
 })
}
async function checked(client:Awaited<ReturnType<typeof portalClient>>){
 const {data:{user},error}=await client.auth.getUser()
 if(error||!user)return null
 const {data:portal,error:pe}=await client.from('ama_client_portals').select('id,name').eq('slug','sri').maybeSingle()
 if(pe||!portal)return null
 const {data:role,error:re}=await client.rpc('ama_client_role',{p_client:portal.id})
 if(re||!['viewer','editor','admin'].includes(role))return null
 return {client,portal,role:role as 'viewer'|'editor'|'admin'}
}
export async function portalAccess(){
 const client=await portalClient()
 const privateAccess=await checked(client)
 if(privateAccess)return privateAccess
 // Existing AMA identity can enter only if an explicit editor/admin membership was granted.
 const staff=await checked(await supabaseServer())
 return staff&&staff.role!=='viewer'?staff:null
}
export async function codeAccess(code:string){
 const email=process.env.AMA_SRI_PORTAL_EMAIL?.trim()
 if(!email||!code||code.length<24||code.length>128)return false
 const client=await portalClient()
 const {error}=await client.auth.signInWithPassword({email,password:code})
 if(error)return false
 if(await checked(client))return true
 await client.auth.signOut({scope:'local'})
 return false
}
