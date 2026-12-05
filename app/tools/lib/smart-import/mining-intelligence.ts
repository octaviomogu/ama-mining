import type { DocumentTable } from './index'

export type MiningPointType =
  | 'vertex'
  | 'midpoint'
  | 'interest'
  | 'monument'
  | 'auxiliary'
  | 'reference'
  | 'unknown'

export type MiningMetadata = {
  datum: string | null
  zone: string | null
  declaredHectares: number | null
  concessionType: string | null
  warnings: string[]
}

export const pointLabels: Record<MiningPointType, string> = {
  vertex: 'Vertice perimetral',
  midpoint: 'Punto medio',
  interest: 'Punto de interes',
  monument: 'Hito de mensura',
  auxiliary: 'Auxiliar de mensura',
  reference: 'Referencia geodesica',
  unknown: 'Sin clasificar',
}

export function normalizeMiningText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function classifyPoint(value: string): MiningPointType {
  const text = normalizeMiningText(value)

  const compact = text.replace(/[^A-Z0-9]/g, '')

  if (
    compact === 'PM' ||
    text.includes('PUNTO MEDIO')
  ) {
    return 'midpoint'
  }

  if (
    compact === 'PI' ||
    text.includes('PUNTO DE INTERES')
  ) {
    return 'interest'
  }

  if (
    compact === 'HM' ||
    text.includes('HITO')
  ) {
    return 'monument'
  }

  if (
    /^AUX/.test(text) ||
    text.includes('AUXILIAR')
  ) {
    return 'auxiliary'
  }

  if (
    /\bIGM\b/.test(text) ||
    /\bASTRO\b/.test(text) ||
    text.includes('REFERENCIA GEODESICA')
  ) {
    return 'reference'
  }

  if (
    /^(L|V|VERTICE)\d+[A-Z]?$/.test(compact)
  ) {
    return 'vertex'
  }

  return 'unknown'
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

export function detectMiningMetadata(
  tables: DocumentTable[]
): MiningMetadata {
  const warnings: string[] = []

  const text = normalizeMiningText(
    tables
      .flatMap(table =>
        table.rows.map(row => row.join(' '))
      )
      .join(' ')
  )

  const datums: string[] = []

  if (/\bPSAD[\s-]*56\b/.test(text)) {
    datums.push('PSAD56')
  }

  if (/\bWGS[\s-]*84\b/.test(text)) {
    datums.push('WGS84')
  }

  if (/\bSAD[\s-]*69\b/.test(text)) {
    datums.push('SAD69')
  }

  if (/\bLA CANOA\b/.test(text)) {
    warnings.push(
      'Referencia La Canoa detectada. Confirmar datum antes de importar.'
    )
  }

  const detectedDatums = unique(datums)

  if (detectedDatums.length > 1) {
    warnings.push(
      'El documento menciona varios datum. Revisar el sistema de cada tabla.'
    )
  }

  const zones: string[] = []

  const zonePattern =
    /\b(?:HUSO|ZONA|ZONE|UTM)\s*[:=-]?\s*(18|19)\s*(?:SUR|S)\b/g

  for (const match of text.matchAll(zonePattern)) {
    zones.push(`${match[1]}S`)
  }

  const detectedZones = unique(zones)

  if (detectedZones.length > 1) {
    warnings.push(
      'Se detectaron varios husos UTM.'
    )
  }

  const areas: number[] = []

  const areaPattern =
    /\b(?:SUPERFICIE|CABIDA)\s*[:=]?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:HA\b|HAS\b|HECTAREAS\b)/g

  for (const match of text.matchAll(areaPattern)) {
    const value = Number(match[1].replace(',', '.'))

    if (Number.isFinite(value) && value > 0) {
      areas.push(value)
    }
  }

  const detectedAreas = [...new Set(areas)]

  if (detectedAreas.length > 1) {
    warnings.push(
      'Existen varias superficies declaradas.'
    )
  }

  const exploration =
    /\bCONCESION(?:ES)?\s+(?:MINERA[S]?\s+)?DE\s+EXPLORACION\b/.test(text)

  const exploitation =
    /\bCONCESION(?:ES)?\s+(?:MINERA[S]?\s+)?DE\s+EXPLOTACION\b/.test(text)

  let concessionType: string | null = null

  if (exploration && !exploitation) {
    concessionType = 'Exploracion'
  }

  if (exploitation && !exploration) {
    concessionType = 'Explotacion'
  }

  return {
    datum:
      detectedDatums.length === 1
        ? detectedDatums[0]
        : null,

    zone:
      detectedZones.length === 1
        ? detectedZones[0]
        : null,

    declaredHectares:
      detectedAreas.length === 1
        ? detectedAreas[0]
        : null,

    concessionType,
    warnings,
  }
}