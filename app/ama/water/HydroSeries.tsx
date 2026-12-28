'use client'
import {useEffect,useRef,useState} from 'react'
import {parseSeries,seriesStats,lineSegments,toCsv,VARIABLES,MAX_BYTES,type Observation,type Frequency,type Variable} from './hydro-series'
import styles from './hydro-series.module.css'
type Station={code:string;name:string}
const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('es-CL',{maximumFractionDigits:4})
const official='https://dga.mop.gob.cl/estadisticas-estaciones-dga/'
function download(name:string,text:string,type:string){const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function SeriesChart({rows,unit}:{rows:Observation[];unit:string}){
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const c=canvas.current;if(!c)return
  const draw=()=>{
   const w=Math.max(260,c.clientWidth),h=260,dpr=Math.min(2,window.devicePixelRatio||1);c.width=w*dpr;c.height=h*dpr
   const ctx=c.getContext('2d');if(!ctx)return
   ctx.scale(dpr,dpr);ctx.fillStyle='#0a2635';ctx.fillRect(0,0,w,h)
   const s=seriesStats(rows);if(!s||s.min===null||s.max===null){ctx.fillStyle='#b9d1d6';ctx.font='13px sans-serif';ctx.fillText('Sin observaciones numéricas',16,30);return}
   const left=68,right=w-18,top=25,bottom=h-38
   let lo=s.min,hi=s.max;if(lo===hi){const pad=Math.max(Math.abs(lo)*.05,.1);lo-=pad;hi+=pad}
   const x=(r:Observation)=>left+(right-left)*(s.expected===1?.5:(r.index-rows[0].index)/(s.expected-1))
   const y=(v:number)=>bottom-(bottom-top)*(v-lo)/(hi-lo)
   ctx.font='11px sans-serif';ctx.textAlign='right';ctx.fillStyle='#bad3d9';ctx.strokeStyle='#31505e'
   for(let i=0;i<=4;i++){const value=lo+(hi-lo)*i/4,yy=y(value);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.fillText(fmt(value),left-6,yy+3)}
   ctx.textAlign='left';ctx.fillText(unit,left,14);ctx.fillText(s.first,left,h-12);ctx.textAlign='right';ctx.fillText(s.last,right,h-12)
   ctx.lineWidth=1.7;ctx.strokeStyle='#60dfd5';ctx.fillStyle='#60dfd5'
   for(const seg of lineSegments(rows)){ctx.beginPath();seg.forEach((r,i)=>i?ctx.lineTo(x(r),y(r.value!)):ctx.moveTo(x(r),y(r.value!)));ctx.stroke();if(seg.length===1){ctx.beginPath();ctx.arc(x(seg[0]),y(seg[0].value!),2.7,0,Math.PI*2);ctx.fill()}}
  }
  const ro=new ResizeObserver(draw);ro.observe(c);draw();return()=>ro.disconnect()
 },[rows,unit])
 return <canvas className={styles.chart} ref={canvas} role="img" aria-label={'Serie temporal en '+unit+'. Los períodos ausentes interrumpen la línea. Valores disponibles en tabla y CSV.'}/>
}
export default function HydroSeries({stations}:{stations:Station[]}){
 const [code,setCode]=useState(''),[variable,setVariable]=useState<Variable>('flow'),[frequency,setFrequency]=useState<Frequency>('monthly'),[unit,setUnit]=useState('m³/s'),[reference,setReference]=useState('')
 const [file,setFile]=useState<File|null>(null),[rows,setRows]=useState<Observation[]|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const sequence=useRef(0)
 const stats=rows?seriesStats(rows):null
 function reset(){sequence.current++;setRows(null);setError('');setBusy(false)}
 const validCode=/^[0-9A-Za-z-]{3,30}$/.test(code.trim())
 async function analyse(){
  reset();const id=sequence.current
  if(!file||!validCode){setError('Indique el código de estación y un CSV.');return}
  if(variable==='level'&&!reference.trim()){setError('Indique la referencia del nivel del pozo; por ejemplo, profundidad bajo brocal.');return}
  if(file.size>MAX_BYTES){setError('El archivo supera 2 MB.');return}
  setBusy(true)
  try{const data=parseSeries(await file.text(),frequency,variable);if(id===sequence.current)setRows(data)}
  catch(e){if(id===sequence.current)setError(e instanceof Error?e.message:'No se pudo leer el CSV.')}
  finally{if(id===sequence.current)setBusy(false)}
 }
 function report(){
  if(!stats||!file)return
  const safe=(s:string)=>s.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,250)
  download('AMA_Hydro_Serie_Resumen.txt',['AMA HYDRO SERIES 0.4.1','Procedencia declarada por el operador; archivo no autenticado frente a la DGA.', 'Estación BNA: '+safe(code),'Archivo: '+safe(file.name),'Referencia oficial: '+official,'Variable: '+VARIABLES[variable].label+' | Unidad: '+unit,'Frecuencia: '+frequency,'Referencia del nivel: '+safe(reference),'Intervalo: '+stats.first+' — '+stats.last,'Observaciones: '+stats.count+' / '+stats.expected,'Sin dato: '+stats.missing,'Cobertura del intervalo: '+fmt(stats.coverage)+' %','Mínimo: '+fmt(stats.min),'Máximo: '+fmt(stats.max),'Media aritmética de datos disponibles: '+fmt(stats.mean),'Sin interpolación ni imputación. No certifica disponibilidad hídrica.'].join('\n'),'text/plain;charset=utf-8')
 }
 return <section className={styles.panel} aria-labelledby="hydro-series-title">
  <header><h3 id="hydro-series-title">AMA Hydro Series</h3><p>Importa mediciones históricas de una estación y una variable. Los archivos se procesan en este navegador, sin enviarlos a AMA.</p></header>
  <div className={styles.links}><a href={official} target="_blank" rel="noreferrer">Consultar estadísticas oficiales DGA ↗</a><a href="https://mapas2.mop.gob.cl/" target="_blank" rel="noreferrer">Descargar reportes históricos ↗</a></div>
  {stations.length>0&&<label>Estaciones de la consulta<select value={stations.some(s=>s.code===code)?code:''} onChange={e=>{setCode(e.target.value);reset()}}><option value="">Elegir estación o ingresar código manualmente</option>{stations.map(s=><option key={s.code} value={s.code}>{s.code} — {s.name}</option>)}</select></label>}
  <div className={styles.controls}>
   <label>Código de estación BNA<input value={code} maxLength={30} onChange={e=>{setCode(e.target.value);reset()}} placeholder="Código del reporte DGA"/></label>
   <label>Variable<select value={variable} onChange={e=>{const v=e.target.value as Variable;setVariable(v);setUnit(VARIABLES[v].units[0]);setReference('');reset()}}>{Object.entries(VARIABLES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select></label>
   <label>Frecuencia<select value={frequency} onChange={e=>{setFrequency(e.target.value as Frequency);reset()}}><option value="monthly">Mensual</option><option value="daily">Diaria</option></select></label>
   <label>Unidad del archivo<select value={unit} onChange={e=>{setUnit(e.target.value);reset()}}>{VARIABLES[variable].units.map(u=><option key={u}>{u}</option>)}</select></label>
  </div>
  {variable==='level'&&<label>Referencia / datum del nivel<input value={reference} maxLength={150} onChange={e=>{setReference(e.target.value);reset()}} placeholder="Profundidad bajo brocal, elevación u otra referencia"/></label>}
  <details><summary>Formato de importación CSV</summary><p>Una serie por archivo, en UTF-8. Cabecera exacta <code>fecha;valor</code>, fechas ISO (AAAA-MM para mensual o AAAA-MM-DD para diaria; también DD/MM/AAAA en diaria). Decimal coma o punto con punto y coma. Campo vacío, NA, N/A o S/D significa sin dato. No utilice separadores de miles. Normalice el reporte original sin modificar sus unidades.</p><button type="button" onClick={()=>download('AMA_Plantilla_Serie.csv',frequency==='monthly'?'fecha;valor\r\n2024-01;\r\n2024-02;\r\n':'fecha;valor\r\n2024-01-01;\r\n2024-01-02;\r\n','text/csv;charset=utf-8')}>Descargar plantilla vacía</button></details>
  <label>Archivo CSV normalizado<input type="file" accept=".csv,text/csv" onChange={e=>{setFile(e.target.files?.[0]??null);reset()}}/></label>
  <div className={styles.buttons}><button type="button" disabled={busy||!file||!validCode} onClick={()=>void analyse()}>{busy?'Analizando…':'Analizar serie'}</button>{rows&&<><button type="button" onClick={()=>download('AMA_Serie_Normalizada.csv',toCsv(rows),'text/csv;charset=utf-8')}>Exportar CSV</button><button type="button" onClick={report}>Exportar resumen</button></>}</div>
  {error&&<p role="alert" className={styles.error}>{error}</p>}
  {rows&&stats&&<div className={styles.results}><p><strong>{code}</strong> · {VARIABLES[variable].label} ({unit}) · {stats.first} a {stats.last}</p><p className={styles.note}>Metadatos declarados por el operador; verifique estación, unidad, frecuencia y procedencia en el reporte original.</p>
   <div className={styles.kpis}>{[['Mediciones',fmt(stats.count)],['Sin dato',fmt(stats.missing)],['Cobertura',fmt(stats.coverage)+' %'],['Mínimo',fmt(stats.min)],['Máximo',fmt(stats.max)],['Media',fmt(stats.mean)]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>
   <SeriesChart rows={rows} unit={unit}/><p className={styles.note}>{stats.explicitMissing} períodos explícitamente sin dato · {stats.absent} períodos sin fila. Cobertura entre primera y última fecha, no del período solicitado. Media aritmética de valores disponibles, no ponderada ni acumulado.</p>
   <div className={styles.table}><table><thead><tr><th>Fecha</th><th>Valor ({unit})</th></tr></thead><tbody>{rows.slice(-25).reverse().map(r=><tr key={r.date}><td>{r.date}</td><td>{r.value===null?'Sin dato':fmt(r.value)}</td></tr>)}</tbody></table></div><p className={styles.note}>Últimas 25 filas como máximo. No acredita disponibilidad hídrica ni reemplaza estudios profesionales.</p>
  </div>}
 </section>
}
