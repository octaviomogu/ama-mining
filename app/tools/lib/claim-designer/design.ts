import {fromGeographic,toGeographic,getProjection,type GeographicPoint} from '../map-engine/projection'
import {createProject,parseProject,type MiningProject} from '../project-engine'
import {generateClaimGrid} from '../claims-engine'
import {evaluateConcession} from '../regulatory-engine'
import {inspectProjectIntegrity} from '../integrity-engine'
import {validatePolygon} from '../geo-engine/validation'
import {analyzePolygon} from '../geo-engine/polygon'
import {boundsOf,fitRectangle,rectangle,initialDimensions,GROUP_MAX_HA,type DesignMode,type FitPolicy,type Fit} from './dimensions'
export const DESIGN_SOURCE='AMA Claim Designer / anteproyecto cartográfico v0.9.8.5'
export const TRANSFER_KEY='ama.claim-designer.transfer.v1'
export const TRANSFER_MAX_AGE=10*60*1000
export type CRS=MiningProject['crs']
export type Candidate={raw:GeographicPoint[];rawHectares:number;crs:CRS;fit:Fit;mode:DesignMode;policy:FitPolicy;vertices:ReturnType<typeof rectangle>;mapVertices:GeographicPoint[];mapCenter:GeographicPoint}
export const isDesignerProject=(p:MiningProject|null|undefined):boolean=>Boolean(p?.sources.some(s=>s.name===DESIGN_SOURCE))
function domain(p:GeographicPoint){
 // Operational continental envelope, not a national border or land classification.
 return Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.lat>=-56.1&&p.lat<=-17.4&&p.lng>=-76&&p.lng<=-66
}
function chooseCRS(raw:readonly GeographicPoint[]):CRS{
 if(raw.length<3||raw.length>40||raw.some(p=>!domain(p)))throw new Error('Dibujo fuera del dominio continental habilitado.')
 const west=raw.some(p=>p.lng<-72),east=raw.some(p=>p.lng>=-72)
 if(west&&east)throw new Error('El dibujo cruza el límite UTM 18/19. Requiere revisión técnica de huso; redibuje dentro de un huso.')
 const north=raw.some(p=>p.lat>=-43.5),south=raw.some(p=>p.lat<-43.5)
 if(north&&south)throw new Error('El dibujo cruza el límite de referencia del art. 16. Requiere revisión profesional.')
 return {zone:west?'18S':'19S',datum:south?'SAD69':'PSAD56'}
}
export function rectangleFromCorners(a:GeographicPoint,b:GeographicPoint):GeographicPoint[]{
 return [{lat:Math.max(a.lat,b.lat),lng:Math.min(a.lng,b.lng)},{lat:Math.max(a.lat,b.lat),lng:Math.max(a.lng,b.lng)},{lat:Math.min(a.lat,b.lat),lng:Math.max(a.lng,b.lng)},{lat:Math.min(a.lat,b.lat),lng:Math.min(a.lng,b.lng)}]
}
export function makeCandidate(rawInput:readonly GeographicPoint[],mode:DesignMode,policy:FitPolicy):Candidate{
 const raw=rawInput.map(p=>({lat:p.lat,lng:p.lng}))
 const crs=chooseCRS(raw)
 const points=raw.map((p,i)=>({...fromGeographic(p,crs),name:'D'+(i+1)}))
 const valid=validatePolygon(points);if(!valid.valid)throw new Error(valid.errors.join(' '))
 const b=boundsOf(points)
 if(b.maxEast-b.minEast>40000||b.maxNorth-b.minNorth>40000)throw new Error('Área de diseño demasiado extensa. Reduzca la selección.')
 const fit=fitRectangle(b,mode,policy)
 if(!fit)throw new Error('No existe una propuesta para esta opción. Reduzca el dibujo o elija ajuste cercano.')
 const vertices=rectangle(fit)
 const mapVertices=vertices.map(p=>toGeographic(p,crs))
 const mapCenter=toGeographic({name:'Centro',east:fit.east,north:fit.north},crs)
 const resultCRS=chooseCRS([...mapVertices,mapCenter])
 if(resultCRS.datum!==crs.datum||resultCRS.zone!==crs.zone)throw new Error('El ajuste salió del sistema de referencia seleccionado. Reduzca el dibujo.')
 // Independently confirm the computed rectangle; group checks run per claim at project creation.
 if(mode!=='exploitation-group'&&evaluateConcession(mode,vertices).status!=='pass')throw new Error('AMA Regulatory rechazó las dimensiones propuestas.')
 return {raw,rawHectares:analyzePolygon(points).hectares,crs,fit,mode,policy,vertices,mapVertices,mapCenter}
}
export function assertDesignerProject(p:MiningProject){
 if(!isDesignerProject(p))throw new Error('Proyecto sin procedencia Claim Designer.')
 const mode=p.classification?.mode
 if(mode!=='exploration'&&mode!=='exploitation-single'&&mode!=='exploitation-group')throw new Error('Tipo de diseño inválido.')
 if(p.metadata.concessionType!==(mode==='exploration'?'exploration':'exploitation'))throw new Error('Clasificación inconsistente.')
 if(p.classification?.stage!==(mode==='exploration'?'pedimento':'manifestacion'))throw new Error('Este proyecto es un anteproyecto inicial; no representa una etapa judicial posterior.')
 const v=p.geometry.perimeter,b=boundsOf(v)
 const w=b.maxEast-b.minEast,h=b.maxNorth-b.minNorth
 if(!initialDimensions(mode,w,h)||v.length!==4||rectangle(b).some(c=>!v.some(q=>q.east===c.east&&q.north===c.north)))throw new Error('La geometría del diseño cambió o no cumple las dimensiones iniciales. Rediseñe desde el visor.')
 const kind=mode==='exploration'?'midpoint':'interest'
 const ref=p.geometry.points.filter(x=>x.kind===kind)
 if(ref.length!==1||ref[0].east!==(b.minEast+b.maxEast)/2||ref[0].north!==(b.minNorth+b.maxNorth)/2)throw new Error('El punto de referencia debe ser el centro de la propuesta inicial.')
 const actual=chooseCRS([...v,ref[0]].map(q=>toGeographic(q,p.crs)))
 if(actual.datum!==p.crs.datum||actual.zone!==p.crs.zone)throw new Error('CRS del diseño no concordante con la ubicación.')
 if(p.metadata.declaredHectares!==w*h/10000)throw new Error('Superficie declarada distinta del diseño. Vuelva al visor.')
 if(mode==='exploitation-group'){
  if(p.geometry.claims.length<2||p.geometry.claims.length>1000||w*h/10000>GROUP_MAX_HA)throw new Error('Grupo fuera de límites iniciales.')
  const a=analyzePolygon(p.geometry.claims[0].vertices).hectares
  if(p.geometry.claims.some(c=>Math.abs(analyzePolygon(c.vertices).hectares-a)>1e-8||evaluateConcession('exploitation-single',c.vertices).status!=='pass'))throw new Error('Pertenencias individuales no válidas o de superficies distintas.')
 }else if(p.geometry.claims.length)throw new Error('El diseño individual no debe incluir pertenencias adicionales.')
 const regulatory=evaluateConcession(mode,v,p.geometry.claims)
 const integrity=inspectProjectIntegrity(p)
 const unresolved=regulatory.checks.some(c=>c.status==='pending'&&!['GROUP_OVERLAP','GROUP_COVERAGE'].includes(c.code))
 if(regulatory.status==='fail'||unresolved||(mode!=='exploitation-group'&&regulatory.status!=='pass')||!integrity.valid)throw new Error('AMA Core: integridad o revisión dimensional rechazada.')
}
export function createDesignProject(candidate:Candidate,nameInput:string,communeInput=''):MiningProject{
 const name=nameInput.trim()
 if(!name||name.length>60||/[\r\n\t]/.test(name))throw new Error('Indique un nombre de hasta 60 caracteres.')
 // Recompute from the drawing, never trust a mutated preview object.
 const c=makeCandidate(candidate.raw,candidate.mode,candidate.policy)
 const {fit,mode,crs}=c
 const p=createProject()
 const kind=mode==='exploration'?'midpoint':'interest'
 const grid=mode==='exploitation-group'?generateClaimGrid({name,originEast:fit.minEast,originNorth:fit.maxNorth,width:fit.cellWidth,height:fit.cellHeight,columns:fit.columns,rows:fit.rows,startNumber:1}):null
 const result:MiningProject={
  ...p,metadata:{...p.metadata,name,commune:communeInput.trim().slice(0,100),concessionType:mode==='exploration'?'exploration':'exploitation',declaredHectares:fit.hectares},
  classification:{...p.classification!,mode,stage:mode==='exploration'?'pedimento':'manifestacion',rulesetVersion:'CL-INITIAL-DESIGN-2026.12'},
  crs,
  geometry:{perimeter:c.vertices,points:[{id:crypto.randomUUID(),kind,name:kind==='midpoint'?'PM':'PI',east:fit.east,north:fit.north,description:'Punto central propuesto; no levantado ni presentado.'}],claims:grid?.claims??[]},
  sources:[{name:DESIGN_SOURCE,importedAt:new Date().toISOString()}],
  notes:'ANTEPROYECTO CARTOGRÁFICO. No presentado ni mensurado. Transformación aproximada '+getProjection(crs).label+'. Comuna indicada por el usuario, no acreditada. Revisar disponibilidad, antecedentes y coordenadas con profesional. Dibujo original WGS84 (lat/lng): '+JSON.stringify(c.raw)+'; política: '+c.policy+'; área dibujada estimada: '+c.rawHectares.toFixed(4)+' ha; propuesta '+fit.width+' x '+fit.height+' m; centro redondeado a 10 m.'
 }
 assertDesignerProject(result)
 return result
}
export function encodeTransfer(p:MiningProject,now=Date.now()):string{
 assertDesignerProject(p)
 return JSON.stringify({version:1,at:now,project:p})
}
export function decodeTransfer(raw:string,now=Date.now()):MiningProject{
 if(raw.length>2_000_000)throw new Error('Transferencia demasiado grande.')
 const envelope=JSON.parse(raw)
 if(envelope?.version!==1||!Number.isFinite(envelope.at)||now-envelope.at<0||now-envelope.at>TRANSFER_MAX_AGE)throw new Error('Transferencia vencida o inválida. Abra el archivo .AMA o vuelva al visor.')
 const p=parseProject(JSON.stringify(envelope.project))
 assertDesignerProject(p)
 return p
}
