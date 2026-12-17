export const SERVICES = [
  {code:'plans',label:'Planos y documentación minera'},
  {code:'constitution',label:'Constitución de concesiones'},
  {code:'survey',label:'Peritaje y mensura'},
  {code:'territorial',label:'Estudio geoespacial y topográfico'},
  {code:'legal',label:'Asesoría legal minera'}
] as const
export type ServiceCode=typeof SERVICES[number]['code']
export const STATES=['received','in_review','responded','closed','cancelled'] as const
export type ServiceStatus=typeof STATES[number]
export const STATUS_LABEL:Record<ServiceStatus,string>={
  received:'Recibida',in_review:'En revisión',responded:'Respuesta disponible',closed:'Cerrada',cancelled:'Cancelada'
}
export const STAFF_NEXT:Record<ServiceStatus,readonly ServiceStatus[]>={
  received:['received','in_review','responded','cancelled'],
  in_review:['in_review','responded','closed','cancelled'],
  responded:['responded','in_review','closed','cancelled'],
  closed:[],cancelled:[]
}
export const isStatus=(v:unknown):v is ServiceStatus=>typeof v==='string'&&(STATES as readonly string[]).includes(v)
export const isCode=(v:unknown):v is ServiceCode=>typeof v==='string'&&SERVICES.some(s=>s.code===v)
export const isUUID=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export function serviceLabel(v:string){return SERVICES.find(s=>s.code===v)?.label??'Servicio profesional'}
export function statusLabel(v:string){return isStatus(v)?STATUS_LABEL[v]:'Estado no disponible'}
export function canCancel(v:string){return v==='received'||v==='in_review'}
export function validateRequest(code:unknown,description:unknown,project:unknown,consent:unknown){
  if(!isCode(code)||typeof description!=='string'||description.trim().length<10||description.trim().length>1500||
    typeof project!=='string'||(project!==''&&!isUUID(project))||consent!=='on')return null
  return {service_code:code,description:description.trim(),project_id:project||null,consent:true}
}
export function validateStaffUpdate(id:unknown,status:unknown,note:unknown,version:unknown){
  if(!isUUID(id)||!isStatus(status)||typeof note!=='string'||note.trim().length>2000||
    (status==='responded'&&!note.trim())||typeof version!=='string'||version.length>50||!Number.isFinite(Date.parse(version)))return null
  return {id,status,response_note:note.trim(),version}
}
