import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabaseServer } from '../lib/server';
export const dynamic='force-dynamic';
export default async function Dashboard(){
 const client=await supabaseServer();const {data:{user},error}=await client.auth.getUser();
 if(error||!user)redirect('/ama/login');
 const {data:projects,error:projectError}=await client.from('ama_projects').select('id,name,updated_at').order('updated_at',{ascending:false}).limit(50);
 async function logout(){'use server';const client=await supabaseServer();const {error}=await client.auth.signOut({scope:'local'});if(error)throw new Error('No se pudo cerrar la sesion');redirect('/ama/login');}
 return <section><p className="text-amber-400">AMA WORKSPACE</p><h1 className="my-3 text-3xl font-bold">Mi espacio de trabajo</h1><p className="text-neutral-300">{user.email}</p><form action={logout} className="my-5"><button className="rounded border border-neutral-600 px-4 py-2">Cerrar sesion</button></form><div className="my-6 rounded-xl border border-neutral-800 p-5"><h2 className="mb-4 text-xl font-semibold">Mis proyectos</h2>{projectError?<p role="alert">No se pudieron consultar los proyectos.</p>:projects?.length?<ul>{projects.map(p=><li key={p.id} className="border-b border-neutral-800 py-3">{p.name}</li>)}</ul>:<p className="text-neutral-400">No hay proyectos visibles.</p>}</div><div className="flex flex-wrap gap-3"><Link href="/tools" className="inline-block rounded bg-amber-400 px-5 py-3 font-semibold text-black">Abrir herramientas AMA</Link><Link href="/ama/services" className="inline-block rounded border border-amber-400 px-5 py-3 font-semibold text-amber-400 hover:bg-amber-400/10">Servicios profesionales</Link></div><div className="mt-4 flex flex-wrap gap-4"><Link href="/tools/plan-studio/polygon" className="underline">Abrir Project Manager / Nube</Link><Link href="/ama/organizations" className="underline">Organizaciones</Link></div></section>;
}
