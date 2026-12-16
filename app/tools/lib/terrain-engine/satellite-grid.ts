// Pure coordinate/raster helpers. Geographic target grid is WGS84, north-up.
export type Bounds = [number,number,number,number]
export type GridTile = {lon:number;lat:number;dx:number;dy:number;width:number;height:number}
export type RasterGrid = {ox:number;oy:number;dx:number;dy:number;width:number;height:number}
export type SamplingPlan = {
  width:number;height:number;window:[number,number,number,number];
  columns:Int32Array;rows:Int32Array
}
export function validBounds(b:unknown):b is Bounds{
  if(!Array.isArray(b)||b.length!==4||!b.every(v=>typeof v==='number'&&Number.isFinite(v)))return false
  const [w,s,e,n]=b
  return w>=-180&&e<=180&&s>=-80&&n<=0&&e>w&&n>s&&e-w<=.16&&n-s<=.16
}
export function tileBounds(tiles:GridTile[]):Bounds {
  if(!tiles.length)throw new Error('Sin superficie para imagen satelital.')
  const b:Bounds=[
    Math.min(...tiles.map(t=>t.lon-t.dx/2)),
    Math.min(...tiles.map(t=>t.lat+(t.height-.5)*t.dy)),
    Math.max(...tiles.map(t=>t.lon+(t.width-.5)*t.dx)),
    Math.max(...tiles.map(t=>t.lat-t.dy/2))
  ]
  if(!validBounds(b))throw new Error('La extensión satelital excede el límite de esta prueba.')
  return b
}
export function outputGrid(b:Bounds,limit=768){
  const [w,s,e,n]=b
  const mx=(e-w)*111320*Math.cos((s+n)*Math.PI/360),my=(n-s)*111132
  const resolution=Math.max(10,mx/limit,my/limit)
  const width=Math.max(2,Math.min(limit,Math.ceil(mx/resolution)))
  const height=Math.max(2,Math.min(limit,Math.ceil(my/resolution)))
  return {width,height,displayMeters:Math.max(mx/width,my/height)}
}
export function pixelCenter(b:Bounds,width:number,height:number,x:number,y:number):[number,number]{
  return [b[0]+(x+.5)*(b[2]-b[0])/width,b[3]-(y+.5)*(b[3]-b[1])/height]
}
export function textureUV(b:Bounds,lon:number,lat:number):[number,number]{
  return [(lon-b[0])/(b[2]-b[0]),(lat-b[1])/(b[3]-b[1])]
}
// PixelIsArea: the GeoTIFF origin specifies the outer edge of the first pixel.
export function samplingPlan(b:Bounds,width:number,height:number,grid:RasterGrid,
  project:(lon:number,lat:number)=>[number,number]):SamplingPlan|null{
  if(!validBounds(b)||!Number.isInteger(width)||!Number.isInteger(height)||
    width<1||height<1||width>768||height>768||
    ![grid.ox,grid.oy,grid.dx,grid.dy].every(Number.isFinite)||grid.dx<=0||grid.dy>=0||
    !Number.isInteger(grid.width)||!Number.isInteger(grid.height)||grid.width<1||grid.height<1)throw new Error('Grilla incompatible.')
  const columns=new Int32Array(width*height).fill(-1),rows=new Int32Array(width*height).fill(-1)
  let minX=grid.width,minY=grid.height,maxX=-1,maxY=-1
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const [lon,lat]=pixelCenter(b,width,height,x,y)
    const [px,py]=project(lon,lat)
    if(!Number.isFinite(px)||!Number.isFinite(py))continue
    const cx=Math.floor((px-grid.ox)/grid.dx),cy=Math.floor((py-grid.oy)/grid.dy)
    if(cx<0||cx>=grid.width||cy<0||cy>=grid.height)continue
    const i=y*width+x;columns[i]=cx;rows[i]=cy
    minX=Math.min(minX,cx);maxX=Math.max(maxX,cx);minY=Math.min(minY,cy);maxY=Math.max(maxY,cy)
  }
  if(maxX<0||maxY<0)return null
  return {width,height,window:[minX,minY,maxX+1,maxY+1],columns,rows}
}
export function composeRGB(plan:SamplingPlan,rgb:ArrayLike<number>){
  const [x0,y0,x1,y1]=plan.window,sourceWidth=x1-x0
  if(rgb.length!==sourceWidth*(y1-y0)*3)throw new Error('Bloque RGB incompleto.')
  const data=new Uint8Array(plan.width*plan.height*4)
  let valid=0
  for(let i=0;i<plan.columns.length;i++){
    const x=plan.columns[i],y=plan.rows[i]
    if(x<0||y<0)continue
    const k=((y-y0)*sourceWidth+x-x0)*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2]
    // TCI no-data is black (0,0,0). Never invent imagery for uncovered locations.
    if(![r,g,b].every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw new Error('RGB no es de 8 bits.')
    if(r===0&&g===0&&b===0)continue
    data.set([r,g,b,255],i*4);valid++
  }
  return {data,coverage:valid/(plan.width*plan.height)}
}
export function utmDefinition(epsg:unknown):string|null{
  if(typeof epsg!=='number'||!Number.isInteger(epsg))return null
  const south=epsg>=32701&&epsg<=32760,north=epsg>=32601&&epsg<=32660
  if(!south&&!north)return null
  return '+proj=utm +zone='+(epsg%100)+(south?' +south':'')+' +datum=WGS84 +units=m +no_defs'
}
// Only trusted Open Data bucket endpoints, never arbitrary URLs supplied by a browser.
const buckets=['sentinel-cogs','e84-earth-search-sentinel-data']
const hosts=buckets.flatMap(b=>[b+'.s3.us-west-2.amazonaws.com',b+'.s3.amazonaws.com',b+'.s3-us-west-2.amazonaws.com'])
export function approvedAsset(raw:unknown):string|null{
  if(typeof raw!=='string'||raw.length>1800)return null
  try{
    let href=raw
    for(const bucket of buckets)if(href.startsWith('s3://'+bucket+'/'))href='https://'+bucket+'.s3.us-west-2.amazonaws.com/'+href.slice(('s3://'+bucket+'/').length)
    const u=new URL(href)
    if(u.protocol!=='https:'||!hosts.includes(u.hostname)||u.port||u.username||u.password||u.search||u.hash||!(/\.tiff?$/i.test(u.pathname)))return null
    return u.href
  }catch{return null}
}
