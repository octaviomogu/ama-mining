import {mountStudy} from './study-ui'
import type {Sample} from './study'
import {parseLayer,MAX_BYTES,waterBalance,type Layer,type Kind} from './layers'
export function mountGeoscience(host:HTMLElement,change:(layer:Layer|null)=>void,signal:AbortSignal,sample?:Sample){
 const drawer=document.createElement('details');drawer.open=!sample;const summary=document.createElement('summary');summary.textContent='Capas e ingeniería';summary.style.cssText='cursor:pointer;font-weight:700;padding:10px 0';drawer.append(summary);host.append(drawer)
 const panel=document.createElement('section')
 panel.style.cssText='padding:14px;border:1px solid #64748b;border-radius:12px;margin:10px 0;display:grid;gap:10px;max-height:58vh;overflow:auto;min-width:0'
 drawer.append(panel)
 const group=document.createElement('details');const label=document.createElement('summary');label.textContent='Cartografía local autorizada';label.style.cursor='pointer';group.append(label);panel.append(group);let container:HTMLElement=group
 const note=document.createElement('small');note.textContent='Importe cartografía autorizada WGS84 (GeoJSON poligonal). La capa permanece en esta sesión, no se envía al servidor. No valida disponibilidad ni permisos. Los colores identifican la categoría, no litologías.';container.append(note)
 const input=(name:string,type:string,value:string)=>{
  const label=document.createElement('label');label.style.cssText='display:grid;gap:4px';label.textContent=name
  const el=document.createElement('input');el.type=type;el.value=value;el.style.cssText='background:#17212b;color:#fff;border:1px solid #64748b;border-radius:6px;padding:8px;max-width:100%';label.append(el);container.append(label);return el
 }
 const category=document.createElement('select');category.setAttribute('aria-label','Tipo de capa');category.style.cssText='background:#17212b;color:white;padding:8px'
 for(const [v,n] of [['geology','Geología'],['hydro','Hidrogeología'],['restrictions','Restricciones']]){const option=document.createElement('option');option.value=v;option.textContent=n;category.append(option)}container.append(category)
 const source=input('Fuente / escala / fecha de datos','text','');source.maxLength=180
 const file=input('Archivo GeoJSON','file','');file.accept='.geojson,.json'
 const msg=document.createElement('p');msg.setAttribute('role','status');container.append(msg)
 let request=0
 const button=(name:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.style.cssText='background:#1d5261;color:white;border-radius:6px;padding:8px';b.addEventListener('click',fn,{signal});container.append(b)}
 button('Cargar capa',()=>{const id=++request;const f=file.files?.[0],kind=category.value as Kind,credit=source.value;if(!f||f.size>MAX_BYTES){msg.textContent='Seleccione un archivo de hasta 2 MB.';return}
  void f.text().then(raw=>{if(signal.aborted||id!==request)return;const layer=parseLayer(raw,kind,credit);change(layer);msg.textContent=layer.features.length+' entidades · '+layer.source+' · cobertura según archivo.'}).catch(e=>{if(!signal.aborted&&id===request)msg.textContent=e instanceof Error?e.message:'Archivo inválido.'})
 })
 button('Quitar capa',()=>{request++;change(null);msg.textContent='Capa retirada.';file.value=''})
 const demand=document.createElement('details');const sub=document.createElement('summary');sub.textContent='Demanda rápida (no disponibilidad)';sub.style.cursor='pointer';demand.append(sub);panel.append(demand);container=demand
 const gross=input('Demanda bruta de proceso (L/s)','number','150'),reuse=input('Recirculación estimada (%)','number','50'),hours=input('Horas de operación al día','number','24'),days=input('Días de operación al año','number','365')
 const output=document.createElement('p');output.setAttribute('role','status');container.append(output)
 button('Calcular demanda de reposición',()=>{try{const els=[gross,reuse,hours,days];if(els.some(e=>!e.value.trim()))throw Error('Complete los valores.');const [g,r,h,d]=els.map(e=>Number(e.value));const b=waterBalance(g,r,h,d);const fmt=(v:number)=>v.toLocaleString('es-CL',{maximumFractionDigits:2});output.textContent=fmt(b.fresh)+' L/s · '+fmt(b.day)+' m³/día · '+fmt(b.year)+' m³/año. Hipótesis simplificada, no acredita oferta.'}catch(e){output.textContent=e instanceof Error?e.message:'Datos inválidos.'}})
 for(const el of [gross,reuse,hours,days])el.addEventListener('input',()=>{output.textContent='Recalcular escenario.'},{signal})
 mountStudy(panel,change,signal,sample)
 signal.addEventListener('abort',()=>{drawer.remove()},{once:true})
}
