export type GeoTab = 'coords' | 'datum' | 'mensura'
export const ROUTES = {
  landing: '/ama',
  workspace: '/ama/dashboard',
  login: '/ama/login',
  project: '/tools/plan-studio/polygon',
  cadastre: '/tools/ama-geo',
  tools: '/tools',
  services: '/ama/services',
  manage: '/ama/services/manage',
  organizations: '/ama/organizations',
  corporate: '/',
} as const

export const TOOL_SECTIONS = [
  { title: 'Proyectos y planos', intro: 'Desde los datos de origen hasta la documentación técnica.', tools: [
    { title: 'Proyecto minero integral', description: 'Importa, genera planos, exporta SHP y estudia el terreno del proyecto.', href: ROUTES.project, icon: 'project' },
    { title: 'Plan Studio', description: 'Diseña planos paramétricos de exploración.', href: '/tools/plan-studio', icon: 'plan' },
    { title: 'MORI CAD', description: 'Dibuja y edita geometrías técnicas en 2D.', href: '/tools/mori-cad', icon: 'cad' },
    { title: 'SHP y mensura', description: 'Prepara vértices, superficies y perímetros.', href: '/tools/geo-tools?tab=mensura', icon: 'layers' },
  ]},
  { title: 'Coordenadas y geodesia', intro: 'Conversión explícita entre sistemas de referencia.', tools: [
    { title: 'Conversor UTM', description: 'Convierte longitud, latitud y coordenadas proyectadas.', href: '/tools/geo-tools?tab=coords', icon: 'pin' },
    { title: 'Transformación de datum', description: 'Selecciona el sistema de origen y destino: WGS84, PSAD56 o SAD69.', href: '/tools/geo-tools?tab=datum', icon: 'globe' },
  ]},
  { title: 'Territorio y gestión minera', intro: 'Consulta antecedentes y prepara decisiones.', tools: [
    { title: 'Catastro minero', description: 'Busca y consulta concesiones y capas catastrales.', href: ROUTES.cadastre, icon: 'map' },
    { title: 'Patentes y rebajas', description: 'Simula patentes y beneficios de una cartera minera.', href: '/tools/patentes', icon: 'calculator' },
  ]},
] as const

export type ToolIcon = typeof TOOL_SECTIONS[number]['tools'][number]['icon']
export const isUUID = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

export function geoTab(value: unknown): GeoTab {
  return value === 'datum' || value === 'mensura' ? value : 'coords'
}
export function cloudLink(id?: string): string {
  return isUUID(id)
    ? ROUTES.project + '?view=cloud&project=' + encodeURIComponent(id) + '#ama-cloud'
    : ROUTES.project + '?view=cloud#ama-cloud'
}
export function cloudIntent(search: string): { open: boolean; id: string | null } {
  const params = new URLSearchParams(search)
  const ids = params.getAll('project')
  const views = params.getAll('view')
  if (views.length !== 1 || views[0] !== 'cloud' || ids.length > 1) return {open:false,id:null}
  return {open:true,id:ids.length === 1 && isUUID(ids[0]) ? ids[0] : null}
}
