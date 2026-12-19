// Pure initial-application fitting. The integration also runs the existing AMA regulatory engine.
// Initial rectangle ratio (Código de Minería art. 46) is stricter than definitive geometry (art. 28 / reglamento art. 8).
export type DesignMode='exploration'|'exploitation-single'|'exploitation-group'
export type XY={east:number;north:number}
export type Bounds={minEast:number;maxEast:number;minNorth:number;maxNorth:number}
export type FitPolicy='cover'|'nearest'
export type Fit=Bounds & {east:number;north:number;width:number;height:number;hectares:number;covers:boolean;cellWidth:number;cellHeight:number;columns:number;rows:number;count:number}
export const INITIAL_MAX_RATIO=5
export const GROUP_MAX_HA=1000
export const MAX_CLAIMS=1000
const EPS=1e-6
export function boundsOf(points:readonly XY[]):Bounds{
 if(points.length<3||points.length>40||points.some(p=>!Number.isFinite(p.east)||!Number.isFinite(p.north)))throw new Error('Dibujo inválido.')
 const b={minEast:Math.min(...points.map(p=>p.east)),maxEast:Math.max(...points.map(p=>p.east)),minNorth:Math.min(...points.map(p=>p.north)),maxNorth:Math.max(...points.map(p=>p.north))}
 if(b.maxEast-b.minEast<EPS||b.maxNorth-b.minNorth<EPS)throw new Error('El dibujo no tiene superficie.')
 if(b.minEast<100000||b.maxEast>900000||b.minNorth<0||b.maxNorth>10000000)throw new Error('Dibujo fuera de rango UTM.')
 return b
}
export function rectangle(b:Bounds){
 return [
  {name:'L1',east:b.minEast,north:b.maxNorth},
  {name:'L2',east:b.maxEast,north:b.maxNorth},
  {name:'L3',east:b.maxEast,north:b.minNorth},
  {name:'L4',east:b.minEast,north:b.minNorth},
 ]
}
export function initialDimensions(mode:DesignMode,width:number,height:number):boolean{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||Math.max(width,height)/Math.min(width,height)>INITIAL_MAX_RATIO+EPS)return false
 const step=mode==='exploration'?1000:100
 if(width%step!==0||height%step!==0)return false
 const area=width*height/10000
 if(mode==='exploration')return width<=15000&&height<=15000&&area>=100&&area<=5000
 if(mode==='exploitation-single')return width<=1000&&height<=1000&&area>=1&&area<=10
 return mode==='exploitation-group'&&area>=2&&area<=GROUP_MAX_HA
}
function cells(mode:DesignMode,width:number,height:number){
 if(mode!=='exploitation-group')return {cellWidth:width,cellHeight:height,columns:1,rows:1,count:1}
 // Choose the largest equal-area rectangular cells that tile this rectangle exactly.
 // Individual cells must obey art. 28/reglamento art. 8. At least two separate pertenencias.
 let best:{cellWidth:number;cellHeight:number;columns:number;rows:number;count:number}|null=null
 for(let w=100;w<=1000;w+=100)for(let h=100;h<=1000;h+=100){
  if(w*h>100000||Math.max(w,h)/Math.min(w,h)>10||width%w||height%h)continue
  const columns=width/w,rows=height/h,count=columns*rows
  if(count<2||count>MAX_CLAIMS)continue
  if(!best||count<best.count||(count===best.count&&Math.abs(w-h)<Math.abs(best.cellWidth-best.cellHeight)))best={cellWidth:w,cellHeight:h,columns,rows,count}
 }
 return best
}
export function fitRectangle(b:Bounds,mode:DesignMode,policy:FitPolicy):Fit|null{
 if(!['exploration','exploitation-single','exploitation-group'].includes(mode)||!['cover','nearest'].includes(policy))throw new Error('Opción de diseño inválida.')
 if(b.minEast>=b.maxEast||b.minNorth>=b.maxNorth)throw new Error('Envolvente inválida.')
 const normalized=boundsOf([{east:b.minEast,north:b.minNorth},{east:b.maxEast,north:b.maxNorth},{east:b.maxEast,north:b.minNorth}])
 const east=Math.round((normalized.minEast+normalized.maxEast)/20)*10
 const north=Math.round((normalized.minNorth+normalized.maxNorth)/20)*10
 const rawW=b.maxEast-b.minEast,rawH=b.maxNorth-b.minNorth
 const step=mode==='exploration'?1000:100
 const max=mode==='exploration'?15000:mode==='exploitation-single'?1000:Math.floor(Math.sqrt(GROUP_MAX_HA*10000*INITIAL_MAX_RATIO)/100)*100
 let best:Fit|null=null,bestScore=Infinity
 for(let w=step;w<=max;w+=step)for(let h=step;h<=max;h+=step){
  if(!initialDimensions(mode,w,h))continue
  const minEast=east-w/2,maxEast=east+w/2,minNorth=north-h/2,maxNorth=north+h/2
  if(minEast<100000||maxEast>900000||minNorth<0||maxNorth>10000000)continue
  const covers=minEast<=b.minEast+EPS&&maxEast>=b.maxEast-EPS&&minNorth<=b.minNorth+EPS&&maxNorth>=b.maxNorth-EPS
  if(policy==='cover'&&!covers)continue
  const intersection=Math.max(0,Math.min(maxEast,b.maxEast)-Math.max(minEast,b.minEast))*Math.max(0,Math.min(maxNorth,b.maxNorth)-Math.max(minNorth,b.minNorth))
  const difference=w*h+rawW*rawH-2*intersection
  const score=policy==='cover'?w*h:Math.abs(w-rawW)/Math.max(rawW,step)+Math.abs(h-rawH)/Math.max(rawH,step)+difference/Math.max(rawW*rawH,w*h)
  if(best&&score>=bestScore-EPS)continue
  const grid=cells(mode,w,h);if(!grid)continue
  bestScore=score
  best={minEast,maxEast,minNorth,maxNorth,east,north,width:w,height:h,hectares:w*h/10000,covers,...grid}
 }
 return best
}
