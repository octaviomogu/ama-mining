import { tileBounds, validBounds } from '../../lib/terrain-engine/satellite-grid'
import type { Bounds,GridTile } from '../../lib/terrain-engine/satellite-grid'

export type SatelliteTexture={
  bounds:Bounds;canvas:HTMLCanvasElement;date:string;cloud:number|null;coverage:number;displayMeters:number;sceneId:string;attribution:string
}
export async function fetchSatellite(tiles:GridTile[],signal:AbortSignal):Promise<SatelliteTexture>{
  const bounds=tileBounds(tiles)
  const r=await fetch('/api/ama/terrain/satellite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(bounds),cache:'no-store',signal})
  const data=await r.json()
  if(!r.ok)throw new Error(typeof data?.error==='string'?data.error:'Imagen satelital no disponible.')
  if(!validBounds(data.bounds)||data.bounds.some((v:number,i:number)=>Math.abs(v-bounds[i])>1e-9)||
    !Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<2||data.height<2||data.width>768||data.height>768||
    typeof data.rgba!=='string'||data.rgba.length>3200000||typeof data.date!=='string'||!Number.isFinite(Date.parse(data.date))||
    typeof data.sceneId!=='string'||typeof data.attribution!=='string'||typeof data.coverage!=='number'||!Number.isFinite(data.coverage)||data.coverage<.95||data.coverage>1||
    typeof data.displayMeters!=='number'||!Number.isFinite(data.displayMeters)||data.displayMeters<=0)throw new Error('Respuesta satelital incompatible.')
  const bytes=atob(data.rgba)
  if(bytes.length!==data.width*data.height*4)throw new Error('Imagen RGB incompleta.')
  const canvas=document.createElement('canvas');canvas.width=data.width;canvas.height=data.height
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo crear la textura.')
  const image=ctx.createImageData(canvas.width,canvas.height)
  for(let i=0;i<bytes.length;i+=4){
    if(bytes.charCodeAt(i+3)===255){
      for(let k=0;k<3;k++)image.data[i+k]=bytes.charCodeAt(i+k)
    }else{
      // Explicit neutral NoData color, never synthetic satellite pixels.
      image.data[i]=89;image.data[i+1]=94;image.data[i+2]=97
    }
    image.data[i+3]=255
  }
  ctx.putImageData(image,0,0)
  return {bounds,canvas,date:data.date,cloud:typeof data.cloud==='number'&&Number.isFinite(data.cloud)&&data.cloud>=0&&data.cloud<=100?data.cloud:null,
    coverage:data.coverage,displayMeters:data.displayMeters,sceneId:data.sceneId,attribution:data.attribution}
}
