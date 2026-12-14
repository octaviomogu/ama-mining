import clipping from 'polygon-clipping'
import proj4 from 'proj4'
import type { FeatureCollection, Geometry, MultiPolygon } from 'geojson'
import type { MiningProject } from '../../lib/project-engine'
import { getProjection } from '../../lib/map-engine/projection'
import type { MapOperation } from '../../lib/map-engine/projection'

type Pair = [number, number]
type Multi = Pair[][][]
function ringArea(r: Pair[]) {
  let a=0
  for(let i=0;i<r.length-1;i++) a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]
  return Math.abs(a)/2
}
function area(m: Multi) { return m.reduce((sum,p)=>sum+ringArea(p[0])-p.slice(1).reduce((s,r)=>s+ringArea(r),0),0) }
export function analyzeCadastre(project: MiningProject, operation: MapOperation, collection: FeatureCollection<Geometry>) {
  const projection=getProjection(project.crs,operation)
  const origin=project.geometry.perimeter[0]
  if(!origin||project.geometry.perimeter.length<3) throw new Error('Perímetro inválido.')
  const ring: Pair[]=project.geometry.perimeter.map(p=>[p.east-origin.east,p.north-origin.north])
  if(ring[0][0]!==ring[ring.length-1][0]||ring[0][1]!==ring[ring.length-1][1])ring.push([...ring[0]])
  const own: Multi=[[ring]], total=area(own)
  if(!Number.isFinite(total)||total<=0)throw new Error('Superficie inválida.')
  let vertices=0
  const rows: {name:string;rol:string;owner:string;state:string;hectares:number;percent:number}[]=[]
  const intersections: Multi[]=[]
  for(const f of collection.features){
    const state=String(f.properties?.SITUACION_CONCESION??'')
    if(state==='ELIMINADA')continue
    if(!['CONSTITUIDA','EN TRAMITE'].includes(state))throw new Error('Situación catastral desconocida.')
    const g=f.geometry
    if(g.type!=='Polygon'&&g.type!=='MultiPolygon')throw new Error('Geometría incompatible.')
    const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates
    const metric: Multi=polygons.map(p=>p.map(r=>{
      if(r.length<4||r[0][0]!==r[r.length-1][0]||r[0][1]!==r[r.length-1][1])throw new Error('Anillo catastral inválido.')
      return r.map(c=>{
        if(++vertices>100000||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||c[1]<-80||c[1]>0)throw new Error('Coordenadas inválidas o límite de complejidad excedido.')
        const [e,n]=proj4('EPSG:4326',projection.definition,[c[0],c[1]])
        if(!Number.isFinite(e)||!Number.isFinite(n))throw new Error('Transformación inválida.')
        return [e-origin.east,n-origin.north] as Pair
      })
    }))
    const hit=clipping.intersection(own,metric)
    const a=area(hit)
    if(!Number.isFinite(a)||a<0||a>total+0.01)throw new Error('Resultado geométrico inconsistente.')
    if(a>0.01){intersections.push(hit);rows.push({name:String(f.properties?.NOMBRE??'Sin nombre'),rol:String(f.properties?.NUMERO_ROL??'')+'-'+String(f.properties?.DV_ROL??''),owner:String(f.properties?.TITULAR_NOMBRE??'Sin dato'),state,hectares:a/10000,percent:100*a/total})}
  }
  const merged=intersections.length?clipping.union(intersections[0],...intersections.slice(1)):[]
  const covered=area(merged)
  if(!Number.isFinite(covered)||covered<0||covered>total+0.01)throw new Error('Unión inconsistente.')
  const geometry: MultiPolygon={type:'MultiPolygon',coordinates:merged.map(p=>p.map(r=>r.map(c=>proj4(projection.definition,'EPSG:4326',[c[0]+origin.east,c[1]+origin.north]))))}
  return {total:total/10000,covered:Math.min(total,covered)/10000,remaining:Math.max(0,total-covered)/10000,percent:Math.min(100,100*covered/total),rows,geometry,approximate:projection.approximate}
}
