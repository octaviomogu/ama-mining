export const REGIONS=['Arica y Parinacota','Tarapacá','Antofagasta','Atacama','Coquimbo','Valparaíso','Metropolitana','O’Higgins','Maule','Ñuble','Biobío','La Araucanía','Los Ríos','Los Lagos','Aysén','Magallanes'] as const
export const TYPES=['No lo sé todavía','Aguas subterráneas (pozo)','Aguas superficiales (río, estero, lago)'] as const
export const USES=['Consumo humano','Riego o agricultura','Industria','Minería','Turismo o inmobiliario','Otro / por determinar'] as const
export const OBJECTIVES=['Constituir un nuevo derecho','Evaluar la disponibilidad hídrica','Comprar o revisar un derecho existente','Regularizar o modificar un derecho','Otro / necesito orientación'] as const
export const PREFIX='AMA WATER STUDIO'
export type Draft={region:string;commune:string;type:string;use:string;objective:string;flow:string;detail:string}
export const EMPTY:Draft={region:'',commune:'',type:TYPES[0],use:'',objective:OBJECTIVES[0],flow:'',detail:''}
export function validLocation(v:Draft){return REGIONS.some(r=>r===v.region)&&v.commune.trim().length>=2&&v.commune.length<=100&&!/[\r\n\u0000-\u001f]/.test(v.commune)}
export function validNeed(v:Draft){return TYPES.some(t=>t===v.type)&&USES.some(u=>u===v.use)&&OBJECTIVES.some(o=>o===v.objective)&&v.flow.length<=20&&(!v.flow.trim()||(/^(\d+([.,]\d+)?|[.,]\d+)$/.test(v.flow.trim())&&Number(v.flow.replace(',','.'))>0&&Number(v.flow.replace(',','.'))<=1000000))&&v.detail.length<=650}
export function requestDescription(v:Draft){return [PREFIX,'Objetivo: '+v.objective,'Región: '+v.region,'Comuna: '+v.commune.trim(),'Fuente: '+v.type,'Uso: '+v.use,'Caudal orientativo (l/s): '+(v.flow.trim()||'Por determinar'),'Antecedentes: '+(v.detail.trim()||'Pendientes de revisión')].join('\n')}
export function readDraft(form:FormData):Draft|null{
 const fields=Object.keys(EMPTY) as (keyof Draft)[]
 const draft={...EMPTY}
 for(const key of fields){const v=form.get(key);if(typeof v!=='string')return null;draft[key]=v}
 return validLocation(draft)&&validNeed(draft)?draft:null
}
