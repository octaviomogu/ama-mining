export type Status='pendiente'|'programado'|'en_ejecucion'|'elaborado'|'presentado'|'en_revision'|'observado'
export type Asset={
 id:string;asset_key:string;name:string;region:string;judicial_role:string;generation:number;extension_year:number;
 study_year:number;sample_year:number;pit_year:number;consolidation_year:number;
 study:Status;sampling:Status;pits:Status;consolidation:Status;extension:Status;
 province:string|null;commune:string|null;court:string|null;national_role:string|null;hectares:number|null;
 coordinates:string|null;datum:string|null;zone:string|null;judgement_date:string|null;expiry_date:string|null;notes:string|null;
}
export type Document={id:string;asset_id:string|null;title:string;category:string;created_at:string}
export const stages=[['study','Estudio de gabinete','study_year'],['sampling','Muestreo','sample_year'],['pits','Calicatas','pit_year'],['consolidation','Consolidación','consolidation_year'],['extension','Prórroga','extension_year']] as const
export const statusLabels:Record<Status,string>={pendiente:'Pendiente',programado:'Programado',en_ejecucion:'En ejecución',elaborado:'Elaborado',presentado:'Presentado',en_revision:'En revisión',observado:'Observado'}
export const countBy=(rows:Asset[],key:'generation'|'region'|'extension_year')=>[...rows.reduce((m,r)=>{const k=String(r[key]);m.set(k,(m.get(k)??0)+1);return m},new Map<string,number>())]
export function filterAssets(rows:Asset[],generation:string,region:string,search:string,activity?:{stage:typeof stages[number][0];year:number}){
 const q=search.trim().toLocaleLowerCase('es-CL')
 return rows.filter(a=>(!generation||String(a.generation)===generation)&&(!region||a.region===region)&&(!q||[a.name,a.asset_key,a.judicial_role,a.region].some(v=>v.toLocaleLowerCase('es-CL').includes(q)))&&(!activity||stages.some(([s,,y])=>s===activity.stage&&a[y]===activity.year)))
}
export function schedule(rows:Asset[],year:number){return stages.map(([key,label,field])=>({key,label,count:rows.filter(a=>a[field]===year).length}))}
export const dateLabel=(v:string|null)=>v??'Pendiente de incorporación'
export function csvCell(v:unknown){const s=String(v??'');return '"'+(/^[\t\r\n=+@-]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"'}
