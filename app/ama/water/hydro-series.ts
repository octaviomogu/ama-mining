export type Frequency='daily'|'monthly'
export type Variable='flow'|'rain'|'level'
export type Observation={date:string;index:number;value:number|null}
export const VARIABLES={flow:{label:'Caudal',units:['m³/s','L/s']},rain:{label:'Precipitación',units:['mm']},level:{label:'Nivel de pozo',units:['m','cm']}} as const
export const MAX_BYTES=2_000_000
export const MAX_ROWS=20_000
function parseDate(raw:string,frequency:Frequency):{date:string;index:number}|null{
 let s=raw.trim()
 if(frequency==='daily'){const d=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);if(d)s=d[3]+'-'+d[2]+'-'+d[1]}
 const m=(frequency==='monthly'?/^(\d{4})-(\d{2})$/:/^(\d{4})-(\d{2})-(\d{2})$/).exec(s)
 if(!m)return null
 const y=Number(m[1]),month=Number(m[2]),day=Number(m[3]??1)
 if(y<1800||y>2100||month<1||month>12||day<1||day>31)return null
 const dt=new Date(Date.UTC(y,month-1,day))
 if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==month-1||dt.getUTCDate()!==day)return null
 return {date:s,index:frequency==='monthly'?y*12+month-1:dt.getTime()/86400000}
}
export function parseSeries(text:string,frequency:Frequency,variable:Variable):Observation[]{
 if(text.length>MAX_BYTES)throw Error('Archivo demasiado grande.')
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(lines.length<2||lines.length>MAX_ROWS+1)throw Error('Se requieren entre 1 y '+MAX_ROWS+' filas de observación.')
 const head=lines[0].toLowerCase().replace(/\s/g,'')
 const sep=head==='fecha;valor'?';':head==='fecha,valor'?',':null
 if(!sep)throw Error('Cabecera requerida: fecha;valor (o fecha,valor).')
 const seen=new Set<number>(),rows:Observation[]=[]
 for(let i=1;i<lines.length;i++){
  const parts=lines[i].split(sep)
  if(parts.length!==2)throw Error('Fila '+(i+1)+': se requieren exactamente fecha y valor.')
  const date=parseDate(parts[0],frequency)
  if(!date)throw Error('Fila '+(i+1)+': fecha no válida para la frecuencia elegida.')
  if(seen.has(date.index))throw Error('Fecha duplicada: '+date.date)
  seen.add(date.index)
  let raw=parts[1].trim()
  const missing=raw===''||/^(NA|N\/A|S\/D)$/i.test(raw)
  let value:number|null=null
  if(!missing){
   if(sep===';')raw=raw.replace(',','.')
   if(!/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(raw))throw Error('Fila '+(i+1)+': valor numérico inválido.')
   value=Number(raw)
   if(!Number.isFinite(value)||Math.abs(value)>1e12||(variable!=='level'&&value<0))throw Error('Fila '+(i+1)+': valor fuera de los límites de importación.')
  }
  rows.push({...date,value})
 }
 rows.sort((a,b)=>a.index-b.index)
 return rows
}
export function seriesStats(rows:readonly Observation[]){
 if(!rows.length)return null
 const values=rows.flatMap(r=>r.value===null?[]:[r.value])
 const expected=rows.at(-1)!.index-rows[0].index+1
 const count=values.length
 return {count,expected,missing:expected-count,explicitMissing:rows.length-count,absent:expected-rows.length,coverage:count/expected*100,min:count?Math.min(...values):null,max:count?Math.max(...values):null,mean:count?values.reduce((a,b)=>a+b,0)/count:null,first:rows[0].date,last:rows.at(-1)!.date}
}
export function lineSegments(rows:readonly Observation[]):Observation[][]{
 const segments:Observation[][]=[]
 let current:Observation[]=[]
 for(const r of rows){
  if(r.value===null||current.length&&r.index!==current.at(-1)!.index+1){if(current.length)segments.push(current);current=[]}
  if(r.value!==null)current.push(r)
 }
 if(current.length)segments.push(current)
 return segments
}
export function toCsv(rows:readonly Observation[]):string{
 return ['fecha;valor',...rows.map(r=>r.date+';'+(r.value===null?'':String(r.value)))].join('\r\n')+'\r\n'
}
