import {waterBalance} from './layers'
export type Demand={gross:number;reuse:number;hours:number;days:number}
export type Supply={label:string;flow:number;hours:number;recovery:number}
export function evaluateSupply(d:Demand,sources:Supply[]){
 const demand=waterBalance(d.gross,d.reuse,d.hours,d.days)
 if(sources.length<1||sources.length>5)throw Error('Ingrese entre 1 y 5 alternativas concurrentes.')
 const items=sources.map(s=>{
  if(!s.label.trim()||s.label.length>100||![s.flow,s.hours,s.recovery].every(Number.isFinite)||s.flow<0||s.flow>100000||s.hours<0||s.hours>24||s.recovery<0||s.recovery>100)throw Error('Revise caudal, horas y rendimiento de las fuentes.')
  return {...s,netDay:s.flow*3.6*s.hours*s.recovery/100}
 })
 const supply=items.reduce((n,s)=>n+s.netDay,0)
 return {demand,items,supply,gap:Math.max(0,demand.day-supply),surplus:Math.max(0,supply-demand.day)}
}
export type Pump={flow:number;lengthKm:number;diameterMm:number;staticHead:number;friction:number;minorK:number;efficiency:number;hours:number;days:number}
export function pumpEstimate(p:Pump){
 const {flow,lengthKm,diameterMm,staticHead,friction,minorK,efficiency,hours,days}=p
 if(!Object.values(p).every(Number.isFinite)||flow<=0||flow>10000||lengthKm<0||lengthKm>500||diameterMm<25||diameterMm>4000||staticHead<0||staticHead>5000||friction<.008||friction>.1||minorK<0||minorK>1000||efficiency<10||efficiency>100||hours<=0||hours>24||days<1||days>366)throw Error('Parámetros fuera del rango del modelo preliminar.')
 const g=9.80665,q=flow/1000,d=diameterMm/1000,v=q/(Math.PI*d*d/4)
 const loss=(friction*lengthKm*1000/d+minorK)*v*v/(2*g)
 const head=staticHead+loss,kw=1000*g*q*head/(efficiency/100)/1000
 return {velocity:v,loss,head,kw,kwhDay:kw*hours,kwhYear:kw*hours*days,warning:v>3||v<.3||head>250?'Velocidad o altura elevada/atípica: requiere evaluación detallada.':'Requiere validación hidráulica y de transitorios.'}
}
export type Sample=(lon:number,lat:number)=>number|null
export type Profile={distance:number;samples:{km:number;z:number|null}[];complete:boolean;net:number|null;rise:number|null}
export function profile(a:[number,number],b:[number,number],sample:Sample):Profile{
 if(![...a,...b].every(Number.isFinite)||[a,b].some(p=>Math.abs(p[0])>180||Math.abs(p[1])>80)||Math.abs(a[0]-b[0])>180)throw Error('Coordenadas de perfil inválidas.')
 const rad=Math.PI/180,dl=(b[0]-a[0])*rad,dp=(b[1]-a[1])*rad
 const h=Math.sin(dp/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dl/2)**2
 const distance=6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))
 if(distance<.03||distance>50)throw Error('Longitud del perfil: 30 m a 50 km.')
 const count=Math.min(501,Math.max(2,Math.ceil(distance/.03)+1))
 const samples=Array.from({length:count},(_,i)=>{const t=i/(count-1);const v=sample(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]));return {km:distance*t,z:typeof v==='number'&&Number.isFinite(v)?v:null}})
 const complete=samples.every(p=>p.z!==null)
 const rise=complete?samples.slice(1).reduce((n,p,i)=>n+Math.max(0,p.z!-samples[i].z!),0):null
 return {distance,samples,complete,net:complete?samples.at(-1)!.z!-samples[0].z!:null,rise}
}
