/** Shared and pure: never imports file-system or privileged server code. */
export const NATURES=['all','ground','surface','unknown'] as const
export const RIGHT_TYPES=['all','consumptive','nonconsumptive','unknown'] as const
export const REGIONS=['Arica y Parinacota','Tarapaca','Antofagasta','Atacama','Coquimbo','Valparaiso','Metropolitana',"O'Higgins",'Maule','Ñuble','Bio Bio','de La Araucania','Los Ríos','de Los Lagos','Aysen','Magallanes'] as const
export type HydroFilter={nature:typeof NATURES[number];right:typeof RIGHT_TYPES[number];region:string;commune:string}
export const DEFAULT_FILTER:HydroFilter={nature:'all',right:'all',region:'',commune:''}
export type NatureCategory='ground'|'surface'|'unknown'
export type HydroRecord={row:number;comuna:string;nature:string;flow:string;unit:string;distance:number;lat:number;lon:number;region:string;rightType:string;source:string;datum:string;zone:string;east:string;north:string;epsg:number|null;accuracy:number|null;renuncia:string;transaccion:string}
export const natureLabels={all:'Todas',ground:'Subterránea',surface:'Superficial',unknown:'Sin clasificación'}
export const rightLabels={all:'Todos',consumptive:'Consuntivo',nonconsumptive:'No consuntivo',unknown:'Sin clasificación'}
export function norm(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')}
export function natureCategory(s:string):NatureCategory{const n=norm(s);return n==='subterranea'?'ground':n.startsWith('superficial')||n.startsWith('superf.')?'surface':'unknown'}
export function rightCategory(s:string):Exclude<HydroFilter['right'],'all'>{const n=norm(s);return n==='consuntivo'?'consumptive':n==='no consuntivo'?'nonconsumptive':'unknown'}
export function parseFilter(value:unknown):HydroFilter|null{
 if(typeof value!=='object'||value===null||Array.isArray(value))return null
 const f=value as Record<string,unknown>
 if(typeof f.nature!=='string'||!NATURES.some(n=>n===f.nature)||typeof f.right!=='string'||!RIGHT_TYPES.some(n=>n===f.right)||typeof f.region!=='string'||(f.region!==''&&!REGIONS.some(r=>r===f.region))||typeof f.commune!=='string'||f.commune.length>80||/[\x00-\x1f\x7f]/.test(f.commune))return null
 return {nature:f.nature as HydroFilter['nature'],right:f.right as HydroFilter['right'],region:f.region,commune:f.commune.trim()}
}
export function matchesFilter(r:{nature:string;type:string;region:string;comuna:string},f:HydroFilter){
 return (f.nature==='all'||natureCategory(r.nature)===f.nature)&&(f.right==='all'||rightCategory(r.type)===f.right)&&(!f.region||norm(r.region)===norm(f.region))&&(!f.commune||norm(r.comuna)===norm(f.commune))
}
export type ReportLayer={key:string;label:string;url:string;count:number|null;geometryMessage?:string;cutoff?:string;records?:HydroRecord[];totalInRadius?:number;breakdown?:Record<NatureCategory,number>;scope?:string;coverage?:string;facts?:{fields:Record<string,string>;lat?:number;lon?:number}[]}
const plain=(v:unknown)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ')
export function makeReport(lat:number,lon:number,radius:number,filter:HydroFilter,at:string,checks:ReportLayer[],message:string){
 const c=checks.find(x=>x.key==='rights')
 const lines=['AMA HYDROGEOLOGICAL INTELLIGENCE 0.4.0','FICHA PRELIMINAR TERRITORIAL | Uso profesional interno','Consulta UTC: '+plain(at),'Punto WGS84: '+lat+', '+lon+' | Radio catastro: '+radius+' m','Filtros sobre catastro: '+natureLabels[filter.nature]+' / '+rightLabels[filter.right]+' / Región: '+(filter.region||'Todas')+' / Comuna exacta: '+(filter.commune||'Todas'),'Resultado: '+plain(message),'','FUENTES Y COBERTURA']
 for(const s of checks){lines.push(plain(s.label)+': '+(s.count===null?'No disponible':s.count)+(s.key==='rights'?' filas filtradas dentro del radio':' coincidencias | alcance: '+plain(s.scope??'punto central')),plain(s.url));if(s.cutoff)lines.push('Corte: '+plain(s.cutoff));if(s.geometryMessage)lines.push(plain(s.geometryMessage));if(s.coverage)lines.push(plain(s.coverage));for(const f of s.facts??[]){lines.push(Object.entries(f.fields).map(([k,v])=>plain(k)+': '+plain(v)).join(' | '));if(f.lat!==undefined&&f.lon!==undefined)lines.push('WGS84: '+f.lat+', '+f.lon)}}
 if(c?.count!==null&&c?.count!==undefined){lines.push('Filas sin filtro en el radio: '+(c.totalInRadius??'No informado'),'Filas incluidas en esta ficha: '+(c.records?.length??0))}
 lines.push('','REGISTROS MÁS PRÓXIMOS (máximo 100, no derechos únicos)')
 for(const r of c?.records??[])lines.push([r.row,r.distance+' m',r.region,r.comuna,r.nature,r.rightType,r.flow,r.unit,r.lat,r.lon,'datum original '+r.datum,'huso '+r.zone,'renuncia '+r.renuncia,'transacción '+r.transaccion].map(plain).join(' | '))
 lines.push('','LIMITACIONES: No acredita disponibilidad hídrica, dominio, vigencia ni ausencia de restricciones. Las capas poligonales se consultan únicamente en el punto central. Las estaciones se consultan en un rectángulo aproximado y son registros de inventario, no mediciones en tiempo real. Los datos de caudal se conservan con su unidad original; no se suman. Verificar resoluciones, coordenadas y antecedentes técnicos con AMA/GDP. No se incluye la identidad del solicitante.','')
 return lines.join('\n')
}
