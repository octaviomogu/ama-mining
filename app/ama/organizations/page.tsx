import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { supabaseServer } from '../lib/server';
export const dynamic='force-dynamic';
export default async function Organizations(){
 const c=await supabaseServer();const {data:{user}}=await c.auth.getUser();if(!user)redirect('/ama/login');
 const {data,error}=await c.from('ama_organizations').select('id,name').order('name').limit(100);
 async function create(form:FormData){'use server';const c=await supabaseServer();const {data:{user}}=await c.auth.getUser();if(!user)redirect('/ama/login');const name=String(form.get('name')??'').trim();if(!name||name.length>160)throw new Error('Nombre invalido');const {error}=await c.rpc('ama_create_organization',{org_name:name});if(error)throw new Error('No se pudo crear la organizacion');revalidatePath('/ama/organizations');}
 return <section className="space-y-5"><Link href="/ama/dashboard">Volver al dashboard</Link><h1 className="text-2xl font-bold">Organizaciones AMA</h1><form action={create} className="flex flex-wrap gap-2"><input name="name" required maxLength={160} placeholder="Nombre de empresa" className="border rounded bg-neutral-900 p-3"/><button className="bg-amber-400 text-black rounded p-3">Crear organizacion</button></form>{error?<p>No se pudieron consultar las organizaciones.</p>:<ul>{data?.map(o=><li key={o.id} className="border-b border-neutral-800 p-3">{o.name}</li>)}</ul>}<p className="text-neutral-400">Creacion inicial. Invitaciones y gestion de miembros pendientes.</p></section>;
}
