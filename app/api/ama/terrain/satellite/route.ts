import type { NextRequest } from 'next/server'
import { boundedJson as reply, readBoundedJson, PayloadLimitError } from '../../response-limits'
import { authorizeTerrain } from '../guard'
import { fromUrl } from 'geotiff'
import proj4 from 'proj4'
import { approvedAsset, composeRGB, outputGrid, samplingPlan, utmDefinition, validBounds } from '../../../../tools/lib/terrain-engine/satellite-grid'
import type { Bounds } from '../../../../tools/lib/terrain-engine/satellite-grid'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=120
const catalog='https://earth-search.aws.element84.com/v1/search'
let busy=false
type Scene={id:string;date:string;cloud:number|null;url:string;bbox:Bounds}

function scenes(raw:unknown,extent:Bounds):Scene[]{
  if(!raw||typeof raw!=='object'||!('features' in raw)||!Array.isArray(raw.features))return []
  const valid:Scene[]=[]
  for(const f of raw.features.slice(0,50)){
    if(!f||typeof f!=='object'||typeof f.id!=='string'||f.id.length>180)continue
    const url=approvedAsset(f.assets?.visual?.href)
    const date=f.properties?.datetime,cloud=f.properties?.['eo:cloud_cover'],bbox=f.bbox
    if(!url||typeof date!=='string'||!Number.isFinite(Date.parse(date))||!Array.isArray(bbox)||bbox.length!==4||!bbox.every((v:unknown)=>typeof v==='number'&&Number.isFinite(v)))continue
    // A whole-view scene is preferred; actual pixel coverage is checked below.
    if(bbox[0]>extent[0]||bbox[1]>extent[1]||bbox[2]<extent[2]||bbox[3]<extent[3])continue
    valid.push({id:f.id,date:new Date(date).toISOString(),cloud:typeof cloud==='number'&&Number.isFinite(cloud)&&cloud>=0&&cloud<=100?cloud:null,url,bbox:bbox as Bounds})
  }
  return valid.sort((a,b)=>(a.cloud??101)-(b.cloud??101)||b.date.localeCompare(a.date))
}

async function findScenes(b:Bounds,signal:AbortSignal){
  // Round out the catalog search area; do not send project names or vertices.
  const coarse=[Math.floor(b[0]*100)/100,Math.floor(b[1]*100)/100,Math.ceil(b[2]*100)/100,Math.ceil(b[3]*100)/100]
  const now=new Date(),since=new Date(now.getTime()-366*86400000)
  const params={collections:['sentinel-2-l2a','sentinel-2-c1-l2a'],bbox:coarse,datetime:since.toISOString()+'/'+now.toISOString(),limit:40}
  const search=(body:unknown)=>fetch(catalog,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',signal,body:JSON.stringify(body)})
  let result=await search({...params,sortby:[{field:'properties.eo:cloud_cover',direction:'asc'}]})
  // Some catalog deployments do not accept the sort extension; retry once.
  if(result.status===400||result.status===422)result=await search(params)
  if(!result.ok)throw new Error('Catálogo satelital no disponible.')
  return scenes(await readBoundedJson(result,4_000_000),b)
}
async function readScene(s:Scene,b:Bounds,signal:AbortSignal){
  const tiff=await fromUrl(s.url,{allowFullFile:false},signal),im=await tiff.getImage()
  const keys=im.getGeoKeys(),[ox,oy]=im.getOrigin(),[dx,dy]=im.getResolution()
  const def=utmDefinition(keys?.ProjectedCSTypeGeoKey)
  if(!def||keys?.GTRasterTypeGeoKey!==1||!(dx>0&&dy<0)||Math.abs(dx-10)>.2||Math.abs(dy+10)>.2||im.getSamplesPerPixel()<3)throw new Error('TCI no compatible.')
  const converter=proj4('EPSG:4326',def),out=outputGrid(b)
  const plan=samplingPlan(b,out.width,out.height,{ox,oy,dx,dy,width:im.getWidth(),height:im.getHeight()},(lon,lat)=>{
    const p=converter.forward([lon,lat]);return [p[0],p[1]]
  })
  if(!plan)return null
  const [x0,y0,x1,y1]=plan.window
  if((x1-x0)*(y1-y0)>4000000)throw new Error('Ventana satelital excesiva.')
  const image=await im.readRasters({window:plan.window,samples:[0,1,2],interleave:true,signal})
  if(!(image instanceof Uint8Array)&&!(image instanceof Uint8ClampedArray))throw new Error('TCI no es RGB de 8 bits.')
  const composed=composeRGB(plan,image)
  if(composed.coverage<.95)return null
  return {bounds:b,width:out.width,height:out.height,rgba:Buffer.from(composed.data).toString('base64'),
    coverage:composed.coverage,displayMeters:out.displayMeters,date:s.date,cloud:s.cloud,sceneId:s.id,
    attribution:'Contains modified Copernicus Sentinel data '+s.date.slice(0,4)+' · Earth Search / AWS Open Data'}
}

export async function POST(req:NextRequest){
  if(process.env.AMA_TERRAIN_ENABLED!=='true')return reply({error:'Motor satelital deshabilitado.'},404)
  if(req.headers.get('origin')!==req.nextUrl.origin)return reply({error:'Origen no autorizado.'},403)
  if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Formato de solicitud incompatible.'},415)
  let held=false
  try{
    let body:unknown
    try{body=await readBoundedJson(req,1000)}catch(e){return reply({error:e instanceof PayloadLimitError?'Solicitud excesiva.':'Extensión inválida.'},e instanceof PayloadLimitError?413:400)}
    if(!validBounds(body))return reply({error:'Extensión satelital inválida o excesiva.'},400)
    if(busy)return reply({error:'Motor satelital ocupado. Intente nuevamente.'},429)
    busy=true;held=true
    const denied=await authorizeTerrain('satellite');if(denied)return denied
    const signal=AbortSignal.any([req.signal,AbortSignal.timeout(90000)])
    const available=await findScenes(body,signal)
    if(!available.length)return reply({error:'No se encontró una escena Sentinel-2 con cobertura del entorno en el último año.'},422)
    let attempted=0
    for(const s of available.slice(0,4)){
      if(signal.aborted)break
      attempted++
      try{
        const result=await readScene(s,body,signal)
        if(result)return reply(result)
      }catch(e){
        // Only safe diagnostic categories, not upstream URLs or project extents.
        const reason=e instanceof Error&&['TCI no compatible.','Ventana satelital excesiva.','TCI no es RGB de 8 bits.','Bloque RGB incompleto.','RGB no es de 8 bits.'].includes(e.message)?e.message:'Fallo de lectura COG o tiempo de espera.'
        console.warn('[AMA Satellite]',reason)
      }
    }
    return reply({error:'No se pudo obtener una textura Sentinel-2 con cobertura suficiente. El relieve sigue disponible.',attempted},422)
  }catch{
    return reply({error:'No se pudo consultar Sentinel-2. Revise conexión e intente nuevamente.'},502)
  }finally{if(held)busy=false}
}
