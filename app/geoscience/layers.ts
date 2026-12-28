export type Point=[number,number]
export type Polygon=Point[][]
export type Kind='geology'|'hydro'|'restrictions'
export const colors:Record<Kind,string>={geology:'#d89b55',hydro:'#40bcbf',restrictions:'#ec7183'}
export type Layer={kind:Kind;source:string;features:{name:string;polygons:Polygon[]}[]}
export const MAX_BYTES=2_000_000
export function parseLayer(raw:string,kind:Kind,source:string):Layer {
 if(new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('Archivo supera 2 MB.')
 if(!Object.hasOwn(colors,kind)||!source.trim()||source.length>180)throw Error('Indique fuente y tipo válidos.')
 const obj=JSON.parse(raw)
 if(obj?.type!=='FeatureCollection'||obj.crs!==undefined||!Array.isArray(obj.features)||!obj.features.length||obj.features.length>300)throw Error('Se requiere GeoJSON RFC 7946 WGS84, 1–300 entidades, sin CRS explícito.')
 let vertices=0,rings=0
 const ring=(r:unknown):Point[]=>{
  if(!Array.isArray(r)||r.length<4||++rings>3000)throw Error('Anillo inválido o límite excedido.')
  const points=r.map(p=>{
   if(!Array.isArray(p)||p.length!==2||!p.every(v=>typeof v==='number'&&Number.isFinite(v))||Math.abs(p[0])>180||Math.abs(p[1])>90||++vertices>50000)throw Error('Coordenada WGS84 inválida o límite excedido.')
   return [p[0],p[1]] as Point
  })
  const a=points[0],b=points.at(-1)!
  if(a[0]!==b[0]||a[1]!==b[1])throw Error('Anillo no cerrado.')
  for(let i=1;i<points.length;i++)if(Math.abs(points[i][0]-points[i-1][0])>180)throw Error('No se admite cruce antimeridiano.')
  return points
 }
 const polygon=(p:unknown):Polygon=>{
  if(!Array.isArray(p)||!p.length)throw Error('Polígono vacío.')
  return p.map(ring)
 }
 const features=obj.features.map((f: any,i:number)=>{
  if(f?.type!=='Feature')throw Error('Entidad inválida.')
  const g=f.geometry
  if(g?.type!=='Polygon'&&g?.type!=='MultiPolygon')throw Error('Solo Polygon y MultiPolygon.')
  if(!Array.isArray(g.coordinates)||!g.coordinates.length)throw Error('Geometría vacía.')
  const polygons:Polygon[]=g.type==='Polygon'?[polygon(g.coordinates)]:g.coordinates.map(polygon)
  const name=typeof f.properties?.name==='string'?f.properties.name.slice(0,120):'Unidad '+(i+1)
  return {name,polygons}
 })
 return {kind,source:source.trim(),features}
}
export type Grid={width:number;height:number;lon:number;lat:number;dx:number;dy:number}
export function pixel(grid:Grid,p:Point):Point{return [(p[0]-grid.lon)/grid.dx+.5,(p[1]-grid.lat)/grid.dy+.5]}
export function paintLayer(canvas:HTMLCanvasElement,grid:Grid,layer:Layer){
 const ctx=canvas.getContext('2d');if(!ctx)return
 ctx.save();ctx.fillStyle=colors[layer.kind];ctx.strokeStyle=colors[layer.kind];ctx.lineWidth=1;ctx.globalAlpha=.48
 for(const f of layer.features)for(const poly of f.polygons){
  ctx.beginPath()
  for(const ring of poly){ring.forEach((p,i)=>{const [x,y]=pixel(grid,p);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.closePath()}
  ctx.fill('evenodd');ctx.stroke()
 }
 ctx.restore()
}
export function asGeoJSON(layer:Layer){
 return {type:'FeatureCollection' as const,features:layer.features.map(f=>({type:'Feature' as const,properties:{name:f.name},geometry:{type:'MultiPolygon' as const,coordinates:f.polygons}}))}
}
export function waterBalance(gross:number,reuse:number,hours:number,days:number){
 if(![gross,reuse,hours,days].every(Number.isFinite)||gross<0||gross>100000||reuse<0||reuse>100||hours<=0||hours>24||days<1||days>366)throw Error('Revise los valores.')
 const fresh=gross*(1-reuse/100)
 return {fresh,day:fresh*3.6*hours,year:fresh*3.6*hours*days}
}
