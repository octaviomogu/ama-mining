import {NextResponse} from 'next/server'
import {portalAccess} from '../../server'
export const dynamic='force-dynamic'
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params
 if(!/^[0-9a-f-]{36}$/i.test(id))return new Response('No disponible',{status:404,headers:{'Cache-Control':'private, no-store'}})
 const access=await portalAccess()
 if(!access)return new Response('No disponible',{status:404,headers:{'Cache-Control':'private, no-store'}})
 const {data,error}=await access.client.from('ama_client_documents').select('object_path').eq('client_id',access.portal.id).eq('id',id).maybeSingle()
 if(error||!data)return new Response('No disponible',{status:404,headers:{'Cache-Control':'private, no-store'}})
 const signed=await access.client.storage.from('ama-client-documents').createSignedUrl(data.object_path,60,{download:true})
 if(signed.error||!signed.data)return new Response('No disponible',{status:404,headers:{'Cache-Control':'private, no-store'}})
 const response=NextResponse.redirect(signed.data.signedUrl,303)
 response.headers.set('Cache-Control','private, no-store')
 response.headers.set('Referrer-Policy','no-referrer')
 return response
}
