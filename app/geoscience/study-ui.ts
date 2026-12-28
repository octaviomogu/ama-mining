import {evaluateSupply,pumpEstimate,profile,type Sample,type Profile} from './study'
import {chileMetadata} from './official'
import type {Layer} from './layers'
const fmt=(n:number)=>n.toLocaleString('es-CL',{maximumFractionDigits:2})
export function mountStudy(panel:HTMLElement,change:(layer:Layer|null)=>void,signal:AbortSignal,sample?:Sample){
 const make=(tag:string,text:string,parent:HTMLElement)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
 const section=(name:string)=>{const el=document.createElement('details');el.style.cssText='border:1px solid #64748b;border-radius:8px;padding:12px';panel.append(el);make('summary',name,el).style.cssText='cursor:pointer;font-weight:700';const body=document.createElement('div');body.style.cssText='display:grid;gap:8px;margin-top:12px';el.append(body);return body}
 const input=(root:HTMLElement,title:string,defaultValue:string,type='number')=>{const l=document.createElement('label');l.style.cssText='display:grid;gap:3px';l.textContent=title;const e=document.createElement('input');e.type=type;e.value=defaultValue;e.style.cssText='background:#17212b;color:white;padding:7px;border:1px solid #64748b;border-radius:5px;max-width:100%';l.append(e);root.append(l);return e}
 const button=(root:HTMLElement,label:string,fn:()=>void)=>{const el=document.createElement('button');el.type='button';el.style.cssText='padding:8px;background:#1d5261;color:white;border-radius:6px';el.textContent=label;el.addEventListener('click',fn,{signal});root.append(el);return el}
 const link=(root:HTMLElement,label:string,url:string)=>{const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noreferrer';a.style.textDecoration='underline';root.append(a)}
 const status=(root:HTMLElement)=>{const e=make('p','',root);e.setAttribute('role','status');e.style.whiteSpace='pre-wrap';return e}
 const num=(el:HTMLInputElement)=>{if(!el.value.trim()||!Number.isFinite(Number(el.value)))throw Error('Complete todos los campos numéricos.');return Number(el.value)}
 const message=(e:unknown)=>e instanceof Error?e.message:'Operación no disponible.'
 let balanceText='',pumpText='',profileText=''
 const official=section('Cartografía geológica de Chile')
 make('p','Unidades geológicas de SERNAGEOMIN. Consulta automática pendiente de aclaración de las condiciones de reutilización. Puedes cargar cartografía local autorizada en el panel de capas.',official)
 link(official,'Metadato oficial de Chile',chileMetadata)
 const bal=section('Comparar demanda y fuentes hipotéticas de agua')
 make('small','Modelo diario agregado: fuentes concurrentes, sin verificar derechos, calidad, disponibilidad, estacionalidad ni almacenamiento.',bal)
 const d=[input(bal,'Demanda bruta (L/s)','150'),input(bal,'Recirculación (%)','50'),input(bal,'Horas de proceso/día','24'),input(bal,'Días de proceso/año','365')]
 const src=['Agua continental','Agua de mar / desalada','Agua regenerada / otra'].map(name=>{make('strong',name,bal);return {label:name,fields:[input(bal,'Caudal bruto supuesto (L/s)','0'),input(bal,'Horas de aporte/día','24'),input(bal,'Rendimiento de tratamiento (%)','100')]}})
 const out=status(bal)
 button(bal,'Calcular escenarios',()=>{try{const [gross,reuse,hours,days]=d.map(num),sources=src.map(s=>{const [flow,hours,recovery]=s.fields.map(num);return {label:s.label,flow,hours,recovery}});const x=evaluateSupply({gross,reuse,hours,days},sources);balanceText=['Demanda de reposición: '+fmt(x.demand.fresh)+' L/s; '+fmt(x.demand.day)+' m³/día; '+fmt(x.demand.year)+' m³/año.','Supuestos: '+JSON.stringify({gross,reuse,hours,days,sources}),...x.items.map(s=>s.label+': '+fmt(s.netDay)+' m³/día'),'Aporte total supuesto: '+fmt(x.supply)+' m³/día. Déficit: '+fmt(x.gap)+'; excedente teórico: '+fmt(x.surplus)+' m³/día.','No acredita disponibilidad o factibilidad.'].join('\n');out.textContent=balanceText}catch(e){balanceText='';out.textContent=message(e)}})
 for(const el of [...d,...src.flatMap(s=>s.fields)])el.addEventListener('input',()=>{balanceText='';out.textContent='Recalcular.'},{signal})
 const pump=section('Estimación de impulsión y energía')
 make('small','Agua dulce, densidad 1.000 kg/m³. Darcy-Weisbach, tubería única, régimen estacionario. No dimensiona bombas ni evalúa presión máxima, golpe de ariete, NPSH o altitud.',pump)
 const p=[input(pump,'Caudal bombeado (L/s)','75'),input(pump,'Longitud de tubería (km)','10'),input(pump,'Diámetro interno (mm)','300'),input(pump,'Desnivel estático positivo (m)','100'),input(pump,'Factor Darcy (adimensional)','0.025'),input(pump,'Coeficiente pérdidas menores K','5'),input(pump,'Eficiencia global (%)','75'),input(pump,'Horas/día','24'),input(pump,'Días/año','365')]
 const po=status(pump)
 button(pump,'Estimar potencia y energía',()=>{try{const [flow,lengthKm,diameterMm,staticHead,friction,minorK,efficiency,hours,days]=p.map(num);const params={flow,lengthKm,diameterMm,staticHead,friction,minorK,efficiency,hours,days};const x=pumpEstimate(params);pumpText=['Supuestos: '+JSON.stringify(params),'Velocidad '+fmt(x.velocity)+' m/s; pérdidas '+fmt(x.loss)+' m; altura dinámica '+fmt(x.head)+' m.','Potencia eléctrica '+fmt(x.kw)+' kW; energía '+fmt(x.kwhDay)+' kWh/día; '+fmt(x.kwhYear)+' kWh/año.',x.warning].join('\n');po.textContent=pumpText}catch(e){pumpText='';po.textContent=message(e)}})
 for(const el of p)el.addEventListener('input',()=>{pumpText='';po.textContent='Recalcular.'},{signal})
 if(sample){
  const prof=section('Perfil topográfico sobre la malla 3D')
  make('small','Coordenadas dentro de la superficie generada. DSM, no perfil geológico del subsuelo. No se rellenan muestras sin datos.',prof)
  const coords=[input(prof,'Longitud A',''),input(prof,'Latitud A',''),input(prof,'Longitud B',''),input(prof,'Latitud B','')]
  const pr=status(prof),canvas=document.createElement('canvas');canvas.width=640;canvas.height=220;canvas.style.cssText='width:100%;max-width:640px;background:#15222b';canvas.setAttribute('aria-label','Perfil topográfico');prof.append(canvas)
  const context=canvas.getContext('2d')
  function draw(x:Profile){if(!context)return;context.clearRect(0,0,640,220);const valid=x.samples.filter(p=>p.z!==null);if(!valid.length)return
   const min=Math.min(...valid.map(p=>p.z!)),max=Math.max(...valid.map(p=>p.z!));context.strokeStyle='#6ee7d9';context.lineWidth=2;context.beginPath();let active=false
   for(const v of x.samples){if(v.z===null){active=false;continue}const px=15+610*v.km/x.distance,py=205-190*(v.z-min)/Math.max(1,max-min);if(active)context.lineTo(px,py);else context.moveTo(px,py);active=true}context.stroke()
   context.fillStyle='#fff';context.font='12px sans-serif';context.fillText(fmt(min)+'–'+fmt(max)+' m',15,13);context.fillText(fmt(x.distance)+' km',550,215)
  }
  button(prof,'Generar perfil',()=>{try{const [x1,y1,x2,y2]=coords.map(num);const x=profile([x1,y1],[x2,y2],sample);draw(x);const n=x.samples.filter(v=>v.z!==null).length;profileText='Perfil DSM '+fmt(x.distance)+' km · '+n+'/'+x.samples.length+' muestras. '+(x.complete?'Desnivel neto '+fmt(x.net!)+' m; ascenso acumulado '+fmt(x.rise!)+' m.':'Perfil incompleto; sin cálculo de desnivel ni ascenso.');pr.textContent=profileText}catch(e){profileText='';pr.textContent=message(e);context?.clearRect(0,0,640,220)}})
  for(const el of coords)el.addEventListener('input',()=>{profileText='';pr.textContent='Recalcular.';context?.clearRect(0,0,640,220)},{signal})
 }
 const report=section('Exportar evaluación preliminar')
 make('small','Exporta solo los escenarios calculados en este panel, no certifica permisos, captaciones ni derechos. No contiene datos de la cuenta.',report)
 button(report,'Descargar TXT',()=>{const txt=['AMA Professional Workspace 1.1.0',new Date().toISOString(),'Evaluación referencial; validar con profesionales.','Cartografía: revisar procedencia y escala de la capa local.',balanceText||'Demanda: no calculada.',pumpText||'Impulsión: no calculada.',profileText||'Perfil: no calculado.'].join('\n\n');const url=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='AMA_Hydro_Study.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)})
}
