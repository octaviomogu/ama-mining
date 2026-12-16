import { fromUrl } from 'geotiff'
const points=[
 ['Arica y Parinacota',-18.48,-70.20],['Tarapacá',-20.25,-69.80],
 ['Antofagasta',-23.60,-69.90],['Atacama',-27.36,-70.20],
 ['Coquimbo',-29.90,-71.10],['Valparaíso',-33.05,-71.30],
 ['Metropolitana',-33.45,-70.50],["O'Higgins",-34.17,-70.60],
 ['Maule',-35.43,-71.50],['Ñuble',-36.60,-72.00],['Biobío',-36.85,-72.90],
 ['Araucanía',-38.73,-72.50],['Los Ríos',-39.80,-73.10],['Los Lagos',-41.30,-72.80],
 ['Aysén',-45.57,-72.00],['Magallanes',-53.15,-70.90]
]
let passed=0
for(const [region,lat,lon] of points){
 const x=Math.floor(lon),y=Math.floor(lat)
 const name='Copernicus_DSM_COG_10_S'+String(-y).padStart(2,'0')+'_00_W'+String(-x).padStart(3,'0')+'_00_DEM'
 try{
  const signal=AbortSignal.timeout(45000)
  const tiff=await fromUrl('https://copernicus-dem-30m.s3.amazonaws.com/'+name+'/'+name+'.tif',{allowFullFile:false},signal)
  const im=await tiff.getImage(),keys=im.getGeoKeys(),[ox,oy]=im.getOrigin(),[dx,dy]=im.getResolution()
  if(keys?.GeographicTypeGeoKey!==4326||keys?.GTRasterTypeGeoKey!==2||!(dx>0&&dy<0)||Math.abs(ox-x)>.001||Math.abs(oy-(y+1))>.001)throw new Error('Georreferencia incompatible con API actual')
  const px=Math.floor((lon-ox)/dx),py=Math.floor((lat-oy)/dy)
  if(px<0||px>=im.getWidth()||py<0||py>=im.getHeight())throw new Error('Punto fuera del raster')
  const x0=Math.max(0,px-16),x1=Math.min(im.getWidth(),px+16),y0=Math.max(0,py-16),y1=Math.min(im.getHeight(),py+16)
  const r=await im.readRasters({window:[x0,y0,x1,y1],samples:[0],interleave:true,signal})
  const nd=im.getGDALNoData(),valid=Array.from(r).filter(v=>Number.isFinite(v)&&v!==nd&&v>=-500&&v<=9000)
  if(!valid.length)throw new Error('No hay datos validos')
  console.log('PASS:',region,'|',valid.length+'/'+r.length,'|',Math.min(...valid).toFixed(1)+' a '+Math.max(...valid).toFixed(1)+' m','|',name)
  passed++
 }catch(e){console.error('FAIL:',region,'|',e.message)}
}
console.log('AMA DEM REGIONAL SAMPLE: '+passed+'/16')
console.log('One sample window per continental region; not a complete territory or accuracy certification.')
if(passed!==16)process.exitCode=1
