import type { NextRequest } from 'next/server'
import { boundedJson as reply, readBoundedJson, PayloadLimitError } from '../../response-limits'
import { authorizeTerrain } from '../guard'
import { fromUrl } from 'geotiff'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 75
const base='https://copernicus-dem-30m.s3.amazonaws.com'
let busy=false
export async function POST(req: NextRequest) {
 if(process.env.AMA_TERRAIN_ENABLED!=='true') return reply({error:'Motor DEM deshabilitado.'},404)
 if(req.headers.get('origin')!==req.nextUrl.origin) return reply({error:'Origen no autorizado.'},403)
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Formato de solicitud incompatible.'},415)
 let held=false
 try {
  const b=await readBoundedJson(req,1000)
  if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite))return reply({error:'Extensión inválida.'},400)
  const [w,s,e,n]=b
  if(w< -180||e>180||s< -80||n>0||e<=w||n<=s||e-w>0.15||n-s>0.15)return reply({error:'Extensión máxima: 0,15 grados por eje.'},400)
  if(busy)return reply({error:'Motor ocupado. Intente nuevamente.'},429)
  busy=true;held=true
  const denied=await authorizeTerrain('dem');if(denied)return denied
  const signal=AbortSignal.any([req.signal,AbortSignal.timeout(45000)])
  const tiles=[];let total=0
  for(let y=Math.floor(s);y<Math.ceil(n);y++)for(let x=Math.floor(w);x<Math.ceil(e);x++){
   const name=`Copernicus_DSM_COG_10_${y<0?'S':'N'}${String(Math.abs(y)).padStart(2,'0')}_00_${x<0?'W':'E'}${String(Math.abs(x)).padStart(3,'0')}_00_DEM`
   const tiff=await fromUrl(`${base}/${name}/${name}.tif`,{allowFullFile:false},signal)
   const im=await tiff.getImage();const keys=im.getGeoKeys();const [ox,oy]=im.getOrigin();const [dx,dy]=im.getResolution()
   if(keys?.GeographicTypeGeoKey!==4326||keys?.GTRasterTypeGeoKey!==2||!(dx>0&&dy<0)||Math.abs(ox-x)>0.001||Math.abs(oy-(y+1))>0.001)throw new Error('Georreferencia raster no compatible.')
   const x0=Math.max(0,Math.floor((w-ox)/dx)),x1=Math.min(im.getWidth(),Math.ceil((e-ox)/dx)+1)
   const y0=Math.max(0,Math.floor((n-oy)/dy)),y1=Math.min(im.getHeight(),Math.ceil((s-oy)/dy)+1)
   const width=x1-x0,height=y1-y0;if(width<=0||height<=0)continue
   total+=width*height;if(total>400000)throw new Error('Superficie excede el límite de muestras.')
   const r=await im.readRasters({window:[x0,y0,x1,y1],samples:[0],interleave:true,signal})
   const nd=im.getGDALNoData()
   const values=Array.from(r as unknown as ArrayLike<number>,v=>Number.isFinite(v)&&v!==nd&&v>=-500&&v<=9000?Math.round(v*100)/100:null)
   tiles.push({name,width,height,lon:ox+x0*dx,lat:oy+y0*dy,dx,dy,values})
  }
  return reply({tiles,queriedAt:new Date().toISOString()})
 }catch(e){if(e instanceof PayloadLimitError)return reply({error:'Solicitud excesiva.'},413);if(e instanceof SyntaxError)return reply({error:'Extensión inválida.'},400);return reply({error:e instanceof Error&&e.message.startsWith('Superficie')?e.message:'No fue posible leer todos los archivos DEM. Revise cobertura y conexión.'},502)}finally{if(held)busy=false}
}
