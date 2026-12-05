import type { UTMPoint } from '../geo-engine/geometry'

export type ProjectPointKind =
  | 'midpoint'
  | 'interest'
  | 'monument'
  | 'auxiliary'
  | 'reference'
  | 'unknown'

export type ProjectPoint = UTMPoint & {
  id: string
  kind: ProjectPointKind
  description: string
}

export type ProjectClassification = {
  mode:
    | 'exploration'
    | 'exploitation-single'
    | 'exploitation-group'
    | 'unknown'

  stage:
    | 'pedimento'
    | 'manifestacion'
    | 'solicitud-sentencia'
    | 'solicitud-mensura'
    | 'mensura'
    | 'constituted'
    | 'unknown'

  jurisdiction: 'CL'
  constitutionDate: string | null
  rulesetVersion: string | null
}

export function createClassification(): ProjectClassification {
  return {
    mode: 'unknown',
    stage: 'unknown',
    jurisdiction: 'CL',
    constitutionDate: null,
    rulesetVersion: null,
  }
}

export type MiningProject = {
  classification?: ProjectClassification
  format: 'AMA_MINING_PROJECT'
  version: 1
  id: string
  createdAt: string
  updatedAt: string

  metadata: {
    name: string
    owner: string
    expert: string
    region: string
    commune: string
    court: string
    caseNumber: string
    concessionType: 'exploration' | 'exploitation' | 'unknown'
    declaredHectares: number | null
  }

  crs: {
    datum: 'PSAD56' | 'WGS84' | 'SAD69'
    zone: '18S' | '19S'
  }

  geometry: {
    perimeter: UTMPoint[]
    points: ProjectPoint[]
    claims: {
      id: string
      name: string
      vertices: UTMPoint[]
    }[]
  }

  sources: {
    name: string
    importedAt: string
  }[]

  notes: string
}

export function createProject(): MiningProject {
  const now = new Date().toISOString()

  return {
    format: 'AMA_MINING_PROJECT',
    version: 1,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,

    metadata: {
      name: 'Nuevo proyecto',
      owner: '',
      expert: '',
      region: '',
      commune: '',
      court: '',
      caseNumber: '',
      concessionType: 'unknown',
      declaredHectares: null,
    },

    crs: {
      datum: 'PSAD56',
      zone: '18S',
    },

    geometry: {
      perimeter: [],
      points: [],
      claims: [],
    },

    classification: createClassification(),

    sources: [],
    notes: '',
  }
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
}

function isPoint(value: unknown): value is UTMPoint {
  if (!isRecord(value)) return false

  return (
    typeof value.name === 'string' &&
    typeof value.east === 'number' &&
    typeof value.north === 'number' &&
    Number.isFinite(value.east) &&
    Number.isFinite(value.north)
  )
}

export function parseProject(text: string): MiningProject {
  const data: unknown = JSON.parse(text)

  if (!isRecord(data)) {
    throw new Error('Archivo AMA no valido.')
  }

  if (
    data.format !== 'AMA_MINING_PROJECT' ||
    data.version !== 1
  ) {
    throw new Error('Formato o version AMA incompatible.')
  }

  if (
    typeof data.id !== 'string' ||
    typeof data.createdAt !== 'string' ||
    typeof data.updatedAt !== 'string' ||
    typeof data.notes !== 'string'
  ) {
    throw new Error('Identificacion del proyecto incorrecta.')
  }

  const metadata = data.metadata
  const crs = data.crs
  const geometry = data.geometry

  if (!isRecord(metadata)) {
    throw new Error('Metadatos incompletos.')
  }

  const textFields = [
    'name', 'owner', 'expert', 'region',
    'commune', 'court', 'caseNumber'
  ]

  if (!textFields.every(key =>
    typeof metadata[key] === 'string'
  )) {
    throw new Error('Metadatos incorrectos.')
  }

  if (
    !['exploration', 'exploitation', 'unknown']
      .includes(String(metadata.concessionType))
  ) {
    throw new Error('Tipo de concesion incompatible.')
  }

  if (
    metadata.declaredHectares !== null &&
    (
      typeof metadata.declaredHectares !== 'number' ||
      !Number.isFinite(metadata.declaredHectares) ||
      metadata.declaredHectares < 0
    )
  ) {
    throw new Error('Superficie declarada incorrecta.')
  }

  if (
    !isRecord(crs) ||
    !['PSAD56', 'WGS84', 'SAD69']
      .includes(String(crs.datum)) ||
    !['18S', '19S'].includes(String(crs.zone))
  ) {
    throw new Error('Referencia geodesica incompatible.')
  }

  if (
    !isRecord(geometry) ||
    !Array.isArray(geometry.perimeter) ||
    !geometry.perimeter.every(isPoint) ||
    !Array.isArray(geometry.points) ||
    !Array.isArray(geometry.claims)
  ) {
    throw new Error('Geometria incompleta o incorrecta.')
  }

  const kinds = [
    'midpoint', 'interest', 'monument',
    'auxiliary', 'reference', 'unknown'
  ]

  for (const point of geometry.points) {
    if (
      !isRecord(point) ||
      !isPoint(point) ||
      typeof point.id !== 'string' ||
      typeof point.description !== 'string' ||
      !kinds.includes(String(point.kind))
    ) {
      throw new Error('Punto especial incorrecto.')
    }
  }

  for (const claim of geometry.claims) {
    if (
      !isRecord(claim) ||
      typeof claim.id !== 'string' ||
      typeof claim.name !== 'string' ||
      !Array.isArray(claim.vertices) ||
      !claim.vertices.every(isPoint)
    ) {
      throw new Error('Pertenencia incorrecta.')
    }
  }

  if (
    !Array.isArray(data.sources) ||
    !data.sources.every(source =>
      isRecord(source) &&
      typeof source.name === 'string' &&
      typeof source.importedAt === 'string'
    )
  ) {
    throw new Error('Fuentes documentales incorrectas.')
  }

  const classification = data.classification

  if (classification !== undefined) {
    if (
      !isRecord(classification) ||
      ![
        'exploration',
        'exploitation-single',
        'exploitation-group',
        'unknown',
      ].includes(String(classification.mode)) ||
      ![
        'pedimento',
        'manifestacion',
        'solicitud-sentencia',
        'solicitud-mensura',
        'mensura',
        'constituted',
        'unknown',
      ].includes(String(classification.stage)) ||
      classification.jurisdiction !== 'CL' ||
      (
        classification.constitutionDate !== null &&
        typeof classification.constitutionDate !== 'string'
      ) ||
      (
        classification.rulesetVersion !== null &&
        typeof classification.rulesetVersion !== 'string'
      )
    ) {
      throw new Error('Clasificacion minera incompatible.')
    }

    const expectedType =
      classification.mode === 'exploration'
        ? 'exploration'
        : classification.mode === 'unknown'
          ? 'unknown'
          : 'exploitation'

    if (
      classification.mode !== 'unknown' &&
      metadata.concessionType !== expectedType
    ) {
      throw new Error('Clasificacion minera inconsistente.')
    }
  }

  return data as unknown as MiningProject
}

export function downloadProject(project: MiningProject) {
  const updated: MiningProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  }

  const blob = new Blob(
    [JSON.stringify(updated, null, 2)],
    { type: 'application/json;charset=utf-8' }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  const filename = project.metadata.name
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')

  link.href = url
  link.download = `${filename || 'proyecto'}.ama`
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)

  return updated
}

export async function readProject(
  file: File
): Promise<MiningProject> {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('El proyecto supera los 10 MB.')
  }

  return parseProject(await file.text())
}