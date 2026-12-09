import type { GeneratedProject } from '../ama-core'
import type { PlanOptions } from './professional-plan'
import { getPlanBounds, createPlanProjection, chooseGridInterval, gridValues, chooseScale, requiredScale, STANDARD_SCALES } from './scale'
export function prepareExploration(g: GeneratedProject, o: PlanOptions) {
  const project = g.project
  const paper = {width:330,height:217}
  const frame = {x:9,y:8,width:166,height:201}
  const bounds = getPlanBounds([...project.geometry.perimeter,...project.geometry.points])
  const scale = o.scale === 'auto' ? chooseScale(bounds,frame,12) : o.scale
  if (!STANDARD_SCALES.includes(scale) || scale < requiredScale(bounds,frame,12)) throw new Error('La geometría no cabe a esta escala.')
  return {project,paper,frame,bounds,scale,projection:createPlanProjection(bounds,frame,scale),interval:chooseGridInterval(scale)}
}
export async function createExplorationPDF(g: GeneratedProject,o: PlanOptions) {
  const {jsPDF}=await import('jspdf')
  const p=prepareExploration(g,o), l=o.legal!, v=p.project.geometry.perimeter
  const pm=p.project.geometry.points.filter(x=>x.kind==='midpoint')
  const targets=v.filter(x=>x.name===l.linked)
  const target=targets.length===1?targets[0]:undefined
  const complete=Object.entries(l).every(([k,x])=>k==='confirmed'?x===true: k==='place'||String(x).trim()!=='') && !!o.owner.trim() && !!o.expert.trim() && pm.length===1 && !!target && v.length===4 && !p.project.geometry.claims.length
  const d=new jsPDF({orientation:'landscape',unit:'mm',format:[330,217],precision:10,compress:true})
  const fmt=(n:number,k=2)=>n.toLocaleString('es-CL',{minimumFractionDigits:k,maximumFractionDigits:k})
  const t=(s:string,x:number,y:number,size=8,w=140)=>{d.setFontSize(size); const a=d.splitTextToSize(s.replace(/[\r\n]/g,' '),w) as string[]; if(a.length>2) throw new Error('Texto demasiado largo para el cajetín: '+s); d.text(a,x,y)}
  const az=(a:{east:number;north:number},b:{east:number;north:number})=>((Math.atan2(b.east-a.east,b.north-a.north)*200/Math.PI+400)%400).toFixed(4)
  const dist=(a:{east:number;north:number},b:{east:number;north:number})=>Math.hypot(b.east-a.east,b.north-a.north)
  const xy=(a:{east:number;north:number})=>p.projection.project(a.east,a.north)
  d.setDrawColor(0);d.setTextColor(0);d.setLineWidth(.3);d.rect(9,8,312,201);d.line(175,8,175,209)
  const a=p.projection.unproject(9,8),b=p.projection.unproject(175,209)
  d.setDrawColor(205);d.setLineWidth(.08)
  for(const e of gridValues(a.east,b.east,p.interval)){const x=p.projection.project(e,0).x;d.line(x,8,x,209);if(x<155)t('E '+fmt(e,0),x+1,207,6,20)}
  for(const n of gridValues(b.north,a.north,p.interval)){const y=p.projection.project(0,n).y;d.line(9,y,175,y);if(y>13)t('N '+fmt(n,0),10,y-1,6,30)}
  d.setDrawColor(0);d.setLineWidth(.65)
  v.forEach((a,i)=>{const b=v[(i+1)%v.length],q=xy(a),r=xy(b);d.line(q.x,q.y,r.x,r.y);t(a.name,q.x+1,q.y-2,8,20);const dx=r.x-q.x,dy=r.y-q.y;const len=Math.hypot(dx,dy);if(len>0){const x=(q.x+r.x)/2+dy/len*5,y=(q.y+r.y)/2-dx/len*5;d.setFontSize(7);d.text(fmt(dist(a,b))+' m / '+az(a,b)+' g',x,y,{align:'center',angle:Math.abs(dy)>Math.abs(dx)?90:0})}})
  for(const a of p.project.geometry.points){const q=xy(a);d.circle(q.x,q.y,1.4);if(a.kind==='midpoint'){d.line(q.x-2,q.y,q.x+2,q.y);d.line(q.x,q.y-2,q.x,q.y+2)};t(a.name,q.x+2,q.y-2,8,30)}
  if(pm.length===1&&target){const q=xy(pm[0]),r=xy(target);d.setLineWidth(.25);d.setLineDashPattern([2,1],0);d.line(q.x,q.y,r.x,r.y);d.setLineDashPattern([],0);t(fmt(dist(pm[0],target))+' m',(q.x+r.x)/2+2,(q.y+r.y)/2-2,7,35)}
  if(v.length===4){const center=xy({east:v.reduce((sum,a)=>sum+a.east,0)/4,north:v.reduce((sum,a)=>sum+a.north,0)/4});d.setFont('helvetica','bold');t(fmt(g.geometry.hectares)+' ha',center.x+3,center.y+9,10,40);d.setFont('helvetica','normal')}
  const line=(y:number)=>d.line(175,y,321,y)
  d.setLineWidth(.25);t('COORDENADAS UTM',180,15,11);line(19);t('PUNTO',180,24);t('NORTE (m)',225,24);t('ESTE (m)',275,24);line(27)
  const rows=[...pm,...v]; if(rows.length>5)throw new Error('Plantilla de exploración: máximo cuatro vértices y un PM.')
  rows.forEach((a,i)=>{const y=32+i*6;t(a.name,180,y,8,40);t(fmt(a.north),225,y,8,48);t(fmt(a.east),275,y,8,44);line(y+2)})
  line(59);t('LIGAZÓN DEL PUNTO MEDIO',180,65,10)
  t(pm.length===1&&target?'PM a '+target.name+' / Azimut UTM: '+az(pm[0],target)+' g':'Ligazón pendiente de confirmar',180,72,8)
  t(pm.length===1&&target?'Distancia UTM: '+fmt(dist(pm[0],target))+' m':'Distancia pendiente',180,78);line(82)
  t('PLANO DE CONCESIÓN DE EXPLORACIÓN',180,89,11);d.setFont('helvetica','bold');t(l.name||p.project.metadata.name,180,98,12,137);d.setFont('helvetica','normal');line(104)
  t('Región: '+l.region,180,110);t('Provincia: '+l.province,180,118);t('Comuna: '+l.commune,180,126);t('Lugar: '+l.place,180,134);line(138)
  t('Fecha pedimento: '+l.date,180,144);t('Inscripción: '+l.registration,180,152,8,137);t('Juzgado: '+l.court+' / Rol: '+l.role,180,164,8,137);line(172)
  t('Interesado: '+o.owner,180,178,8,137);line(186)
  t('Datum: '+p.project.crs.datum+' / UTM '+p.project.crs.zone,180,192,8,82);t('Superficie: '+fmt(g.geometry.hectares)+' ha',180,198);t('Escala 1:'+fmt(p.scale,0),180,204)
  d.line(265,198,317,198);t(o.expert||'Profesional',266,203,7,52);t('Firma pendiente',266,207,6,52)
  const meters=p.interval, mm=p.projection.metersToMillimeters(meters);for(let i=0;i<4;i++){d.setFillColor(i%2===0?'#000000':'#FFFFFF');d.rect(18+i*mm/4,194,mm/4,2,'FD')}t('0',18,192,6);t(fmt(meters/2,0),18+mm/2,192,6);t(fmt(meters,0)+' m',18+mm,192,6,25)
  d.line(163,23,163,12);d.line(163,12,161,16);d.line(163,12,165,16);t('N UTM',150,11,7,24)
  t(complete?'PARA REVISIÓN Y FIRMA':'BORRADOR - ANTECEDENTES PENDIENTES',180,214,7)
  return d
}
