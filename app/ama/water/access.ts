import {supabaseServer} from '../lib/server'
/** Keep this helper on the server. Authorization fails closed, including RPC errors. */
export async function waterStaff() {
 if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)return {kind:'unconfigured'} as const
 try{
  const client=await supabaseServer()
  const {data:{user},error}=await client.auth.getUser()
  if(error||!user)return {kind:'anonymous'} as const
  const {data:staff,error:staffError}=await client.rpc('ama_is_service_staff')
  if(staffError||staff!==true)return {kind:'forbidden'} as const
  return {kind:'staff',client} as const
 }catch{return {kind:'unavailable'} as const}
}
