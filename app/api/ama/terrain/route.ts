import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
const reply = (data: unknown, status = 200) => NextResponse.json(data, {status, headers:{'Cache-Control':'no-store'}})
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV !== 'development' || process.env.AMA_TERRAIN_ENABLED !== 'true') return reply({error:'Terrain experimental deshabilitado.'},404)
  if (req.headers.get('origin') !== req.nextUrl.origin) return reply({error:'Origen no autorizado.'},403)
  try {
    const raw = await req.text()
    if(raw.length > 12000) return reply({error:'Solicitud demasiado grande.'},413)
    const body = JSON.parse(raw) as {points?: unknown}
    if(!Array.isArray(body.points)||body.points.length<1||body.points.length>100) return reply({error:'Se requieren entre 1 y 100 puntos.'},400)
    const points = body.points as {lat:number;lng:number}[]
    if(points.some(p=>!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||p.lat < -80||p.lat > 0||Math.abs(p.lng)>180)) return reply({error:'Coordenadas inválidas.'},400)
    const url = new URL('https://api.open-meteo.com/v1/elevation')
    url.searchParams.set('latitude',points.map(p=>p.lat.toFixed(7)).join(','))
    url.searchParams.set('longitude',points.map(p=>p.lng.toFixed(7)).join(','))
    const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)})
    if(!r.ok) return reply({error:'Proveedor de elevación no disponible.'},502)
    const d=await r.json() as {elevation?:unknown}
    if(!Array.isArray(d.elevation)||d.elevation.length!==points.length||d.elevation.some(v=>typeof v!=='number'||!Number.isFinite(v)||v < -500||v > 9000)) return reply({error:'Elevaciones incompletas o inválidas.'},502)
    return reply({elevation:d.elevation,queriedAt:new Date().toISOString()})
  } catch {return reply({error:'No fue posible consultar elevaciones.'},502)}
}
