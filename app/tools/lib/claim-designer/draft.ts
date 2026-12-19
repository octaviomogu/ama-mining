import {assertDesignerProject} from './design'
import type {MiningProject} from '../project-engine'
import {boundsOf} from './dimensions'
export type DraftFields={court:string;applicant:string;nationality:string;address:string;profession:string;marital:string;representative:string;province:string;place:string;priorRight:string}
const missing=(v:string,label:string)=>v.trim().replace(/[\r\n]+/g,' ')||'['+label+' PENDIENTE]'
export function buildInitialDraft(project:MiningProject,f:DraftFields):string{
 assertDesignerProject(project)
 const mode=project.classification!.mode
 const exploration=mode==='exploration'
 const b=boundsOf(project.geometry.perimeter)
 const width=b.maxEast-b.minEast,height=b.maxNorth-b.minNorth
 const point=project.geometry.points.find(p=>p.kind===(exploration?'midpoint':'interest'))!
 const count=exploration?1:mode==='exploitation-group'?project.geometry.claims.length:1
 const hectares=project.metadata.declaredHectares!
 const title=exploration?'PEDIMENTO MINERO':'MANIFESTACIÓN MINERA'
 return [
  'AMA MINING STUDIO — BORRADOR DE TRABAJO — NO PRESENTAR',
  'Propuesta cartográfica aproximada. Revisión jurídica y geodésica pendiente.',
  'No acredita disponibilidad, prioridad, inscripción ni constitución.',
  '',
  'EN LO PRINCIPAL: '+title+'.',
  '',
  'S.J.L. EN LO CIVIL DE '+missing(f.court,'JUZGADO COMPETENTE'),
  '',
  missing(f.applicant,'NOMBRE/RAZÓN SOCIAL')+', nacionalidad '+missing(f.nationality,'NACIONALIDAD')+', domicilio '+missing(f.address,'DOMICILIO')+'.',
  'Profesión u oficio y estado civil (cuando proceda): '+missing(f.profession,'PROFESIÓN U OFICIO')+' / '+missing(f.marital,'ESTADO CIVIL')+'.',
  'Representación, identidad y personería si corresponde: '+missing(f.representative,'ANTECEDENTES DE REPRESENTACIÓN / NO APLICA')+'.',
  '',
  'En conformidad con los artículos '+(exploration?'34, 35, 43 y 46':'34, 35, 44, 45 y 46')+' del Código de Minería, se propone solicitar '+(exploration?'una concesión de exploración':'la constitución de '+count+' pertenencia(s) de explotación')+' bajo la denominación '+project.metadata.name+'.',
  'Lugar/predio o asiento minero y antecedentes de ubicación: '+missing(f.place,'LUGAR')+'. Provincia: '+missing(f.province,'PROVINCIA')+'. Comuna indicada: '+missing(project.metadata.commune,'COMUNA')+'.',
  (exploration?'Punto medio':'Punto de interés')+' propuesto en UTM '+project.crs.zone+', Datum '+project.crs.datum+': Este '+point.east.toFixed(2)+' m, Norte '+point.north.toFixed(2)+' m.',
  'El terreno se proyecta como un rectángulo de '+width+' metros E-O por '+height+' metros N-S, centrado en el punto de referencia indicado, de '+hectares+' hectáreas en total.',
  ...(exploration?[]:[
    'Número de pertenencias: '+count+'. Superficie individual propuesta: '+(hectares/count)+' hectáreas.',
    'Denominaciones: '+(mode==='exploitation-group'?project.geometry.claims[0].name+' a '+project.geometry.claims[project.geometry.claims.length-1].name:project.metadata.name)+'.',
    'Antecedentes del descubrimiento y manifestación: [COMPLETAR SEGÚN HECHOS EFECTIVOS, NO DECLARADOS POR AMA].',
    'Uso del derecho de una concesión de exploración vigente: '+missing(f.priorRight,'CONFIRMAR SI CORRESPONDE Y ACREDITAR')+'.'
  ]),
  '',
  'POR TANTO, se propone solicitar a S.S. tener por presentado el '+title.toLowerCase()+' y disponer lo que en derecho corresponda para su tramitación, previa revisión y complementación profesional.',
  '',
  '[FIRMA / IDENTIFICACIÓN / ANTECEDENTES PENDIENTES]',
  '',
  'ANEXO DE TRABAJO (no sustituye los antecedentes exigidos por el tribunal)',
  'Vértice; Este (m); Norte (m)',
  ...project.geometry.perimeter.map(p=>p.name+'; '+p.east.toFixed(2)+'; '+p.north.toFixed(2)),
  '',
  'Control antes de presentar: revisar competencia territorial y provincia, identificación y personería, reglas legales vigentes, transformación geodésica, datos de catastro y prioridad, nombre y hechos efectivamente acreditados; confirmar las coordenadas y las dimensiones.',
  'Este documento no fue presentado ante ningún tribunal.'
 ].join('\r\n')
}
