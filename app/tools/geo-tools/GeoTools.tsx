'use client';
import React, { useMemo, useState } from 'react';
import proj4 from 'proj4';

type Crs = 'EPSG:4326'|'EPSG:32718'|'EPSG:32719'|'EPSG:24878'|'EPSG:24879'|'EPSG:29188'|'EPSG:29189';
type Pair = [number,number];
type Vertex = {id:string,x:number,y:number};
type Tab = 'coords'|'datum'|'mensura';
const systems: {code:Crs; label:string}[] = [
  {code:'EPSG:4326',label:'WGS84 geográficas (longitud, latitud)'},
  {code:'EPSG:32718',label:'WGS84 / UTM 18S'},
  {code:'EPSG:32719',label:'WGS84 / UTM 19S'},
  {code:'EPSG:24878',label:'PSAD56 / UTM 18S'},
  {code:'EPSG:24879',label:'PSAD56 / UTM 19S'},
  {code:'EPSG:29188',label:'SAD69 / UTM 18S'},
  {code:'EPSG:29189',label:'SAD69 / UTM 19S'},
];
proj4.defs('EPSG:32718','+proj=utm +zone=18 +south +datum=WGS84 +units=m +no_defs');
proj4.defs('EPSG:32719','+proj=utm +zone=19 +south +datum=WGS84 +units=m +no_defs');
// Transformaciones de tres parámetros: referenciales, NO aptas sin validar parámetros regionales para mensuras oficiales.
proj4.defs('EPSG:24878','+proj=utm +zone=18 +south +ellps=intl +towgs84=-288,175,-376 +units=m +no_defs');
proj4.defs('EPSG:24879','+proj=utm +zone=19 +south +ellps=intl +towgs84=-288,175,-376 +units=m +no_defs');
proj4.defs('EPSG:29188','+proj=utm +zone=18 +south +ellps=aust_SA +towgs84=-57,1,-41 +units=m +no_defs');
proj4.defs('EPSG:29189','+proj=utm +zone=19 +south +ellps=aust_SA +towgs84=-57,1,-41 +units=m +no_defs');
const css: Record<string, React.CSSProperties> = {
  page:{minHeight:'100vh',padding:'clamp(12px, 3vw, 24px)',background:'var(--ama-bg)',color:'var(--ama-text)',fontFamily:'Arial, sans-serif'},
  frame:{maxWidth:1190,margin:'0 auto'},
  card:{background:'var(--ama-surface)',border:'1px solid var(--ama-line)',borderRadius:14,padding:20,marginTop:16},
  input:{width:'100%',boxSizing:'border-box',background:'var(--ama-field)',color:'var(--ama-text)',border:'1px solid var(--ama-line)',padding:'12px',borderRadius:8,fontSize:14},
  label:{display:'block',marginBottom:6,color:'var(--ama-muted)',fontSize:13},
  btn:{background:'var(--ama-action)',border:0,color:'var(--ama-on-action)',borderRadius:9,padding:'12px 16px',fontWeight:700,cursor:'pointer'},
  secondary:{background:'var(--ama-raised)',border:'1px solid var(--ama-line)',color:'var(--ama-text)',borderRadius:9,padding:'11px 15px',cursor:'pointer'},
  grid:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(240px,100%),1fr))',gap:15},
  note:{fontSize:13,lineHeight:1.6,color:'var(--ama-muted)'},
};
function download(name:string,content:string,type:string){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function convert(p:Pair,src:Crs,dst:Crs):Pair {const q=proj4(src,dst,p);if(!q.every(Number.isFinite))throw new Error('Resultado no válido');return [q[0],q[1]];}
function area(pts:Pair[]):number {let sum=0;for(let i=0;i<pts.length;i++){const [x,y]=pts[i], [u,v]=pts[(i+1)%pts.length];sum+=x*v-u*y;}return Math.abs(sum/2);}
function perimeter(pts:Pair[]):number {return pts.reduce((s,[x,y],i)=>{const [u,v]=pts[(i+1)%pts.length];return s+Math.hypot(x-u,y-v)},0)}
function format(x:number){return Number.isFinite(x)?x.toFixed(3):'—'}
function parseLines(text:string):Pair[] {return text.trim().split(/\r?\n/).filter(Boolean).map((line,i)=>{const t=line.trim().split(/[;,\t ]+/).filter(Boolean);if(t.length!==2)throw new Error(`Fila ${i+1}: escribe dos números separados por espacio, tabulador o punto y coma.`);const a=Number(t[0]),b=Number(t[1]);if(!Number.isFinite(a)||!Number.isFinite(b))throw new Error(`Fila ${i+1}: coordenadas inválidas (usa punto decimal).`);return [a,b]});}
function label(code:Crs){return systems.find(x=>x.code===code)?.label||code}
function isUTM(code:Crs){return code!=='EPSG:4326'}
export default function GeoTools({initialTab='coords'}:{initialTab?:Tab}){
 const [tab,setTab]=useState<Tab>(initialTab); const [src,setSrc]=useState<Crs>('EPSG:4326');const [dst,setDst]=useState<Crs>('EPSG:32718');
 const [raw,setRaw]=useState('-73.05 -36.82\n-73.06 -36.83');const [rows,setRows]=useState<Pair[]>([]);const [error,setError]=useState('');
 const [shapeCode,setShapeCode]=useState<Crs>('EPSG:24878');const [name,setName]=useState('CONCESIÓN DEMOSTRATIVA');const [vertices,setVertices]=useState<Vertex[]>([]);const [filename,setFilename]=useState('');
 const [pdfBusy,setPdfBusy]=useState(false);const [pdfCandidate,setPdfCandidate]=useState('');const [pdfScanNote,setPdfScanNote]=useState('');
 const [pdfInfo,setPdfInfo]=useState<{name:string;size:number;url:string}|null>(null);
 const [inputVertices,setInputVertices]=useState('698000 5940000\n699000 5940000\n699000 5939000\n698000 5939000'); const [featureNote,setFeatureNote]=useState('');
 const analyzePDF=async()=>{if(!pdfInfo)return;setPdfBusy(true);setError('');setPdfCandidate('');try{
   const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
   pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
   const response=await fetch(pdfInfo.url);const bytes=new Uint8Array(await response.arrayBuffer());
   const document=await pdfjs.getDocument({data:bytes}).promise;
   const pages:string[]=[];let matchCount=0;
   for(let p=1;p<=Math.min(document.numPages,30);p++){
     const page=await document.getPage(p);const content=await page.getTextContent();
     const items=content.items.filter((item):item is typeof item & {str:string,transform:number[]} => 'str' in item);
     const lines=new Map<number,{x:number,s:string}[]>();
     for(const item of items){const y=Math.round(item.transform[5]/4)*4;const a=lines.get(y)||[];a.push({x:item.transform[4],s:item.str});lines.set(y,a)}
     pages.push([...lines.entries()].sort((a,b)=>b[0]-a[0]).map(([_,parts])=>parts.sort((a,b)=>a.x-b.x).map(x=>x.s).join(' ')).join('\n'));
   }
   const coordRows:string[]=[];
   const numeric=(s:string)=>Number(s.replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.'));
   for(const line of pages.join('\n').split(/\n/)){
     const tokens=line.trim().split(/[\s;|]+/).filter(Boolean);
     const vals=tokens.map(numeric);
     for(let i=0;i<tokens.length-1;i++){
       const a=vals[i],b=vals[i+1];
       // Chilean UTM easting/northing heuristic, plausibility alone never validates a vertex.
       if(Number.isFinite(a)&&Number.isFinite(b)&&a>=100000&&a<=900000&&b>=3000000&&b<=8000000){
         const key=`${a.toFixed(3)} ${b.toFixed(3)}`;
         if(!coordRows.includes(key)){coordRows.push(key);matchCount++}break;
       }
     }
   }
   setPdfCandidate(coordRows.join('\n'));
   setPdfScanNote(`PDF: ${document.numPages} páginas; analizadas ${pages.length}. ${matchCount} pares numéricos candidatos. Revisa cada par y su orden: pueden incluir auxiliares, hitos y otras tablas.`);
   if(!matchCount)setPdfScanNote(`Se analizaron ${pages.length} páginas sin encontrar pares UTM candidatos. Si el PDF es escaneado requiere OCR externo, o introduce los vértices manualmente.`);
 }catch(e){setError(`No se pudo extraer texto del PDF: ${(e as Error).message}`)}finally{setPdfBusy(false)}};
 const adoptPdfVertices=()=>{try{const lines=pdfCandidate.trim().split(/\r?\n/).filter(Boolean);const pairs=parseLines(lines.join('\n'));if(pairs.length<3)throw new Error('Selecciona al menos tres vértices válidos.');if(pairs.length>2000)throw new Error('Demasiados vértices (máximo 2000).');setVertices(pairs.map(([x,y],i)=>({id:`V${i+1}`,x,y})));setFilename(pdfInfo?.name||'PDF');setFeatureNote('Vértices candidatos importados del texto del PDF, revisados manualmente. El CRS elegido es DECLARADO por el usuario, no detectado del archivo.');setError('')}catch(e){setError((e as Error).message)}};
 const exportMori=()=>{if(!validPolygon)return;const p=coords.map(([x,y])=>({x,y}));const layer='mensura';const project={format:'MORI-CAD',version:1,project:name,unit:'m',layers:[{id:layer,name:`Mensura preliminar ${shapeCode}`,color:'#e6bc6f',visible:true},{id:'etiquetas',name:'Vértices',color:'#67c8d8',visible:true}],entities:[{id:1,type:'polyline',layer,points:[...p,{...p[0]}]},...vertices.map((v,i)=>({id:i+2,type:'text',layer:'etiquetas',a:{x:v.x,y:v.y},text:v.id,height:Math.max(1,Math.sqrt(area(coords))/130),rotation:0}))],attachments:[]};download('ama_mining_mensura_preliminar.mori',JSON.stringify(project,null,2),'application/json;charset=utf-8')};
 const coords=useMemo<Pair[]>(()=>vertices.map(v=>[v.x,v.y]),[vertices]);const validPolygon=coords.length>=3;
 const stats=useMemo(()=>validPolygon?{area:area(coords),perimeter:perimeter(coords)}:null,[coords,validPolygon]);
 const bounds=useMemo(()=>{if(!validPolygon)return null;let xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);let minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);let d=Math.max(maxX-minX,maxY-minY)*.10||10;return {minX:minX-d,maxX:maxX+d,minY:minY-d,maxY:maxY+d}},[coords,validPolygon]);
 const setExample=()=>{setVertices(parseLines(inputVertices).map(([x,y],i)=>({id:`V${i+1}`,x,y})));setFilename('Coordenadas ingresadas manualmente');setFeatureNote('Las coordenadas manuales se interpretan según EPSG seleccionado.');setError('')};
 const handleConversion=()=>{try{let points=parseLines(raw);if(src==='EPSG:4326')for(const [lon,lat] of points){if(Math.abs(lon)>180||Math.abs(lat)>90)throw new Error('Longitud o latitud fuera de rango. Orden esperado: longitud latitud.')};setRows(points.map(p=>convert(p,src,dst)));setError('')}catch(e){setRows([]);setError((e as Error).message)}};
 const handleFile=async(file:File)=>{try{setError('');const extension=file.name.toLowerCase();let features:any[]=[];if(extension.endsWith('.geojson')||extension.endsWith('.json')){const geo=JSON.parse(await file.text());features=geo.type==='FeatureCollection'?geo.features:[geo.type==='Feature'?geo:{type:'Feature',geometry:geo}];setShapeCode('EPSG:32718');setFeatureNote('GeoJSON interpretado como WGS84 (longitud/latitud); geometría convertida a UTM WGS84 18S. Verifica el huso correspondiente.');}
 else if(extension.endsWith('.zip')){const shp=(await import('shpjs')).default;const geo=await shp(await file.arrayBuffer());const collections=Array.isArray(geo)?geo:[geo];features=collections.flatMap((g:any)=>g.type==='FeatureCollection'?g.features:[]);setShapeCode('EPSG:32718');setFeatureNote('SHP leído con shpjs y convertido a coordenadas geográficas si el PRJ es reconocible. Resultado proyectado en WGS84/UTM 18S para previsualización. Verifica origen, huso y Datum antes de utilizarlo.');}
 else throw new Error('Formato no soportado. Usa ZIP Shapefile (con .shp, .shx, .dbf y .prj) o GeoJSON.');
 const f=features.find((f:any)=>f?.geometry?.type==='Polygon'||f?.geometry?.type==='MultiPolygon');if(!f)throw new Error('No se encontraron polígonos. La versión inicial admite Polygon y MultiPolygon (primer anillo exterior).');
 const g=f.geometry;const ring:Pair[]=g.type==='Polygon'?g.coordinates[0]:g.coordinates[0][0];const open=ring.length>1&&ring[0][0]===ring[ring.length-1][0]&&ring[0][1]===ring[ring.length-1][1]?ring.slice(0,-1):ring;
 if(open.length<3)throw new Error('El polígono no contiene al menos tres vértices.');
 // GeoJSON RFC 7946 y shpjs producen coordenadas geográficas lon/lat.
 const utm=open.map(p=>convert(p,'EPSG:4326','EPSG:32718'));setVertices(utm.map(([x,y],i)=>({id:`V${i+1}`,x,y})));setFilename(file.name);setName(String(f.properties?.NOMBRE||f.properties?.nombre||file.name.replace(/\.[^.]+$/,'')));setTab('mensura');
 }catch(e){setError(`No se pudo importar: ${(e as Error).message}`)}};
 const exportGeojson=()=>{if(!validPolygon)return;const ring=coords.map(p=>convert(p,shapeCode,'EPSG:4326'));download('ama_mining_poligono.geojson',JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{nombre:name,origen_crs:shapeCode,advertencia:'Borrador no certificado'},geometry:{type:'Polygon',coordinates:[[...ring,ring[0]]]}}]},null,2),'application/geo+json')};
 const exportCSV=()=>{if(!validPolygon)return;download('ama_mining_vertices.csv',`Vertice;Este_m;Norte_m;EPSG\n${vertices.map(v=>`${v.id};${v.x.toFixed(3)};${v.y.toFixed(3)};${shapeCode}`).join('\n')}`,'text/csv;charset=utf-8')};
 const exportDraft=()=>{if(!validPolygon)return;let t=`AMA MINING — BORRADOR DE ANTECEDENTES TÉCNICOS DE MENSURA\nNO CONSTITUYE ACTA OFICIAL NI PLANO CERTIFICADO\n\nNombre: ${name}\nArchivo: ${filename||'Ingreso manual'}\nSistema de coordenadas: ${label(shapeCode)} (${shapeCode})\nÁrea plana estimada: ${(stats!.area/10000).toFixed(4)} ha\nPerímetro plano estimado: ${stats!.perimeter.toFixed(3)} m\n\nVÉRTICES\n${vertices.map(v=>`${v.id}\tE ${format(v.x)}\tN ${format(v.y)}`).join('\n')}\n\nOBSERVACIONES\n${featureNote}\nLas coordenadas, superficie, orientación, correspondencia legal y método de transformación requieren validación por profesional competente. No acredita títulos, hitos, auxiliar de mensura, triangulación, ni cumplimiento documental reglamentario.\n`;download('ama_mining_borrador_mensura.txt',t,'text/plain;charset=utf-8')};
 return <main style={css.page}><div style={css.frame}>
  <div style={{display:'flex',gap:16,justifyContent:'space-between',alignItems:'center',flexWrap:'wrap'}}><div><h1 style={{margin:'8px 0 3px',fontSize:30}}>Coordenadas y geodesia</h1><div style={css.note}>Conversión UTM, transformación de datum y preparación de antecedentes de mensura.</div></div><div style={{fontSize:12,color:'var(--ama-muted)'}}>Herramienta técnica preliminar — Chile</div></div>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:25}}>{([['coords','Conversor UTM'],['datum','Cambio de Datum'],['mensura','SHP y Mensura']] as [Tab,string][]).map(([key,title])=><button key={key} type="button" aria-pressed={tab===key} style={tab===key?css.btn:css.secondary} onClick={()=>{setTab(key);setError('');setRows([])}}>{title}</button>)}</div>
  {tab!=='mensura'?<div style={css.card}>
   <h2 style={{marginTop:0}}>{tab==='coords'?'Conversor de coordenadas':'Transformación entre sistemas geodésicos'}</h2>
   <div style={css.grid}><div><label style={css.label}>Sistema de origen</label><select style={css.input} value={src} onChange={e=>setSrc(e.target.value as Crs)}>{systems.map(s=><option value={s.code} key={s.code}>{s.label}</option>)}</select></div><div><label style={css.label}>Sistema de destino</label><select style={css.input} value={dst} onChange={e=>setDst(e.target.value as Crs)}>{systems.map(s=><option value={s.code} key={s.code}>{s.label}</option>)}</select></div></div>
   <p style={css.note}>Ingresa una coordenada por línea. Para WGS84 geográficas: <strong>longitud latitud</strong> en grados decimales; para UTM: <strong>Este Norte</strong> en metros. Usa punto decimal.</p>
   <textarea style={{...css.input,height:155,resize:'vertical'}} value={raw} onChange={e=>setRaw(e.target.value)}/><div style={{display:'flex',gap:10,marginTop:14,flexWrap:'wrap'}}><button style={css.btn} onClick={handleConversion}>Transformar coordenadas</button><button style={css.secondary} disabled={!rows.length} onClick={()=>download('ama_mining_conversion.csv',`X;Y;CRS\n${rows.map(p=>`${p[0].toFixed(7)};${p[1].toFixed(7)};${dst}`).join('\n')}`,'text/csv;charset=utf-8')}>Exportar CSV</button></div>
   {rows.length>0&&<div style={{overflowX:'auto',marginTop:20}}><table style={{borderCollapse:'collapse',width:'100%',fontSize:14}}><thead><tr style={{color:'var(--ama-accent)'}}><th style={{textAlign:'left',padding:8}}>N.º</th><th style={{textAlign:'left',padding:8}}>{isUTM(dst)?'Este (m)':'Longitud (°)'}</th><th style={{textAlign:'left',padding:8}}>{isUTM(dst)?'Norte (m)':'Latitud (°)'}</th></tr></thead><tbody>{rows.map((p,i)=><tr key={i}><td style={{padding:8,borderTop:'1px solid var(--ama-line)'}}>{i+1}</td><td style={{padding:8,borderTop:'1px solid var(--ama-line)'}}>{p[0].toFixed(isUTM(dst)?3:8)}</td><td style={{padding:8,borderTop:'1px solid var(--ama-line)'}}>{p[1].toFixed(isUTM(dst)?3:8)}</td></tr>)}</tbody></table></div>}
   <p style={{...css.note,marginTop:18}}><strong>Precisión:</strong> las transformaciones PSAD56/SAD69 usan parámetros geocéntricos genéricos de 3 traslaciones y pueden diferir de las transformaciones regionales aplicables. No utilices estos valores en mensuras oficiales sin verificar operación EPSG, área de validez y puntos de control. Para WGS84 ↔ UTM se usa proyección cartográfica.</p>
  </div>:<div style={css.card}>
   <h2 style={{marginTop:0}}>SHP → antecedentes y plano preliminar</h2>
   <div style={css.grid}><div><label style={css.label}>Nombre de la concesión</label><input style={css.input} value={name} onChange={e=>setName(e.target.value)}/></div><div><label style={css.label}>CRS de las coordenadas proyectadas</label><select style={css.input} value={shapeCode} onChange={e=>setShapeCode(e.target.value as Crs)}>{systems.filter(s=>s.code!=='EPSG:4326').map(s=><option value={s.code} key={s.code}>{s.label}</option>)}</select></div></div>
   <div style={{...css.grid,marginTop:16}}><div><label style={css.label}>Importar ZIP Shapefile o GeoJSON</label><input type="file" accept=".zip,.geojson,.json" style={{...css.input,padding:8}} onChange={e=>{const f=e.target.files?.[0];if(f)void handleFile(f)}}/><div style={{...css.note,marginTop:6}}>ZIP: incluye .shp, .shx, .dbf y .prj. En este MVP se usa el primer polígono y no se incluyen huecos internos.</div></div><div><label style={css.label}>O pegar vértices Este Norte (un vértice por fila)</label><textarea style={{...css.input,height:120}} value={inputVertices} onChange={e=>setInputVertices(e.target.value)}/><button style={{...css.secondary,marginTop:8}} onClick={()=>{try{setExample()}catch(e){setError((e as Error).message)}}}>Dibujar vértices ingresados</button></div></div>
   <div style={{...css.card,marginTop:16,background:'var(--ama-raised)'}}>
     <h3 style={{marginTop:0,color:'var(--ama-accent)'}}>Adjuntar plano o acta PDF</h3>
     <p style={css.note}>Selecciona un PDF para consultarlo junto a la geometría SHP. Puedes visualizarlo y analizar su capa de texto para detectar PARES CANDIDATOS de coordenadas UTM. Debes revisar, depurar y ordenar los vértices antes de formar el polígono. No incluye OCR para documentos escaneados.</p>
     <input type="file" accept=".pdf,application/pdf" style={{...css.input,padding:8}} onChange={e=>{const f=e.target.files?.[0];if(!f)return; if(f.type!=='application/pdf'&&!f.name.toLowerCase().endsWith('.pdf')){setError('Selecciona un archivo PDF válido.');return}if(f.size>30*1024*1024){setError('PDF demasiado grande: máximo 30 MB para esta vista.');return}setPdfInfo(old=>{if(old)URL.revokeObjectURL(old.url);return {name:f.name,size:f.size,url:URL.createObjectURL(f)}});setError('');e.target.value=''}}/>
     {pdfInfo&&<div style={{marginTop:14}}><div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center',justifyContent:'space-between'}}><div style={css.note}><strong>{pdfInfo.name}</strong> · {(pdfInfo.size/1024/1024).toFixed(2)} MB · Solo referencia</div><button style={css.secondary} onClick={()=>setPdfInfo(old=>{if(old)URL.revokeObjectURL(old.url);return null})}>Quitar PDF</button></div><iframe src={pdfInfo.url} title={'Vista PDF: '+pdfInfo.name} style={{width:'100%',height:480,border:'1px solid #345064',borderRadius:10,background:'#fff',marginTop:12}}/><p style={css.note}>Si Chrome no muestra el documento embebido, utiliza el visor de PDF del navegador. El archivo permanece local y no se envía al servidor por esta interfaz.</p></div>}
     {pdfInfo&&<div style={{marginTop:14,borderTop:'1px solid #345064',paddingTop:14}}>
       <button style={css.btn} onClick={()=>void analyzePDF()} disabled={pdfBusy}>{pdfBusy?'Analizando PDF...':'Detectar coordenadas en texto PDF'}</button>
       <p style={css.note}>{pdfScanNote||'Analiza las páginas con texto seleccionable. Los números encontrados NO son necesariamente vértices de la concesión.'}</p>
       {pdfCandidate&&<><label style={css.label}>Candidatos Este Norte (edita, elimina filas ajenas al perímetro y ordénalas)</label>
       <textarea style={{...css.input,height:155}} value={pdfCandidate} onChange={e=>setPdfCandidate(e.target.value)} />
       <div style={{display:'flex',gap:9,marginTop:10,flexWrap:'wrap'}}><button style={css.btn} onClick={adoptPdfVertices}>Crear polígono con vértices revisados</button></div></>}
     </div>}
   </div>
   {validPolygon&&<><div style={{...css.grid,marginTop:20}}><div style={{...css.card,marginTop:0}}><div style={css.note}>Superficie geométrica plana</div><div style={{fontSize:28,fontWeight:800}}>{(stats!.area/10000).toFixed(4)} <span style={{fontSize:16}}>ha</span></div></div><div style={{...css.card,marginTop:0}}><div style={css.note}>Perímetro geométrico plano</div><div style={{fontSize:28,fontWeight:800}}>{stats!.perimeter.toFixed(3)} <span style={{fontSize:16}}>m</span></div></div></div>
   <div style={{background:'#071622',border:'1px solid #345064',borderRadius:12,marginTop:20,padding:12,overflow:'hidden'}}><svg viewBox="0 0 780 370" width="100%" role="img" aria-label="Plano esquemático de polígono en coordenadas proyectadas"><defs><pattern id="geo-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" stroke="#203a4b" fill="none"/></pattern></defs><rect width="780" height="370" fill="url(#geo-grid)"/><text x="20" y="25" fontSize="14" fill="#c8e5ee">{name}</text><text x="740" y="25" fontSize="15" fill="#7adbd9">N ↑</text>{bounds&&<g>{(()=>{const W=bounds.maxX-bounds.minX,H=bounds.maxY-bounds.minY;const scale=Math.min(650/W,275/H);const get=(p:Pair):Pair=>[390+(p[0]-(bounds.minX+bounds.maxX)/2)*scale,192-(p[1]-(bounds.minY+bounds.maxY)/2)*scale];const points=coords.map(p=>get(p).join(',')).join(' ');return <><polygon points={points} fill="#22b5b733" stroke="#40d9d1" strokeWidth="2"/>{coords.map((p,i)=>{const [x,y]=get(p);return <g key={i}><circle cx={x} cy={y} r="4" fill="#f3cb6d"/><text x={x+7} y={y-8} fill="#fff" fontSize="12">V{i+1}</text></g>})}</>})()}</g>}<text x="20" y="350" fill="#91b5c4" fontSize="12">Esquema proporcional · {shapeCode} · No sustituye plano oficial</text></svg></div>
   <div style={{display:'flex',gap:9,flexWrap:'wrap',marginTop:16}}><button style={css.btn} onClick={exportCSV}>Descargar vértices CSV</button><button style={css.secondary} onClick={exportGeojson}>Exportar GeoJSON WGS84</button><button style={css.secondary} onClick={exportDraft}>Borrador de antecedentes TXT</button><button style={css.btn} onClick={exportMori}>Exportar para MORI CAD (.mori)</button><button style={css.secondary} onClick={()=>window.print()}>Imprimir vista / PDF</button></div>
   <div style={{overflowX:'auto',marginTop:17}}><table style={{borderCollapse:'collapse',width:'100%',fontSize:13}}><thead><tr><th style={{textAlign:'left',padding:8}}>Vértice</th><th style={{textAlign:'left',padding:8}}>Este (m)</th><th style={{textAlign:'left',padding:8}}>Norte (m)</th></tr></thead><tbody>{vertices.map(v=><tr key={v.id}><td style={{borderTop:'1px solid var(--ama-line)',padding:7}}>{v.id}</td><td style={{borderTop:'1px solid var(--ama-line)',padding:7}}>{format(v.x)}</td><td style={{borderTop:'1px solid var(--ama-line)',padding:7}}>{format(v.y)}</td></tr>)}</tbody></table></div>
   <p style={css.note}>{featureNote}</p></>}
   <p style={{...css.note,marginTop:15}}><strong>Importante:</strong> esta vista genera un plano esquemático y antecedentes preliminares, no un acta de mensura reglamentaria. No incorpora levantamiento de terreno, hitos físicos, auxiliar, triangulación, ni certificación de SERNAGEOMIN. El cambio de selector EPSG no reproyecta coordenadas previamente cargadas; vuelve a importarlas o transfórmalas previamente si cambia el sistema.</p>
  </div>}
  {error&&<div role="alert" style={{background:'var(--ama-raised)',color:'var(--ama-danger)',border:'1px solid var(--ama-danger)',padding:15,borderRadius:8,marginTop:14}}>{error}</div>}
  <p style={{...css.note,marginTop:28}}>© AMA MINING · Geo Tools 0.4 · Procesamiento local en el navegador. No se envían los archivos cargados a un servidor desde esta interfaz.</p>
 </div></main>
}
