import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
export async function proxy(request:NextRequest){
 let response=NextResponse.next({request});
 if(request.nextUrl.pathname==='/portal/sri'||request.nextUrl.pathname.startsWith('/portal/sri/')){
  const options={name:'ama-sri-session',path:'/portal/sri',httpOnly:true,sameSite:'strict' as const,secure:process.env.NODE_ENV==='production'};
  const c=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{cookieOptions:options,cookies:{getAll:()=>request.cookies.getAll().filter(x=>x.name==='ama-sri-session'||x.name.startsWith('ama-sri-session.')),setAll(items){items.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});items.forEach(({name,value,options:opts})=>response.cookies.set(name,value,{...opts,path:'/portal/sri',httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'}));}}});
  await c.auth.getUser();
  response.headers.set('Cache-Control','private, no-store');response.headers.set('X-Robots-Tag','noindex, nofollow');response.headers.set('Referrer-Policy','no-referrer');
  return response;
 }
 const c=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{cookies:{getAll:()=>request.cookies.getAll(),setAll(items){items.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});items.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
 await c.auth.getUser();
 response.headers.set('Cache-Control','private, no-store');
 return response;
}
export const config={matcher:['/ama/dashboard/:path*','/ama/organizations/:path*','/ama/services/:path*','/ama/water/:path*','/agua/solicitudes/:path*','/tools/plan-studio/polygon','/portal/sri/:path*']};
