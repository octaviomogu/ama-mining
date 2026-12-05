import type {
  ProjectPoint,
  ProjectPointKind,
} from '../project-engine'

export const LAYER_CONFIG: Record<
  ProjectPointKind,
  { label: string; color: string }
> = {
  midpoint: {
    label: 'Punto medio',
    color: '#E2E8F0',
  },
  interest: {
    label: 'Punto de interes',
    color: '#38BDF8',
  },
  monument: {
    label: 'Hito de mensura',
    color: '#22C55E',
  },
  auxiliary: {
    label: 'Auxiliar de mensura',
    color: '#A855F7',
  },
  reference: {
    label: 'Referencia geodesica',
    color: '#F59E0B',
  },
  unknown: {
    label: 'Sin clasificar',
    color: '#94A3B8',
  },
}

export const LAYER_KINDS =
  Object.keys(LAYER_CONFIG) as ProjectPointKind[]

export type PointInput = {
  name: string
  east: string
  north: string
  kind: ProjectPointKind
  description: string
}

export function validatePoint(
  input: PointInput
): string[] {
  const errors: string[] = []

  if (!input.name.trim()) {
    errors.push('Debe indicar un nombre.')
  }

  const east = Number(input.east)
  const north = Number(input.north)

  if (
    !input.east.trim() ||
    !Number.isFinite(east) ||
    east < 100000 ||
    east > 900000
  ) {
    errors.push('Coordenada Este UTM incorrecta.')
  }

  if (
    !input.north.trim() ||
    !Number.isFinite(north) ||
    north < 0 ||
    north > 10000000
  ) {
    errors.push('Coordenada Norte UTM incorrecta.')
  }

  if (!LAYER_KINDS.includes(input.kind)) {
    errors.push('Tipo de punto incorrecto.')
  }

  return errors
}

export function createLayerPoint(
  input: PointInput
): ProjectPoint {
  const errors = validatePoint(input)

  if (errors.length) {
    throw new Error(errors.join(' '))
  }

  return {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    east: Number(input.east),
    north: Number(input.north),
    kind: input.kind,
    description: input.description.trim(),
  }
}

export function updateLayerPoint(
  points: ProjectPoint[],
  id: string,
  input: PointInput
): ProjectPoint[] {
  const errors = validatePoint(input)

  if (errors.length) {
    throw new Error(errors.join(' '))
  }

  if (!points.some(point => point.id === id)) {
    throw new Error('Punto no encontrado.')
  }

  return points.map(point =>
    point.id === id
      ? {
          ...point,
          name: input.name.trim(),
          east: Number(input.east),
          north: Number(input.north),
          kind: input.kind,
          description: input.description.trim(),
        }
      : point
  )
}

export function removeLayerPoint(
  points: ProjectPoint[],
  id: string
): ProjectPoint[] {
  return points.filter(point => point.id !== id)
}

export function groupLayerPoints(
  points: ProjectPoint[]
) {
  return LAYER_KINDS.map(kind => ({
    kind,
    ...LAYER_CONFIG[kind],
    points: points.filter(
      point => point.kind === kind
    ),
  }))
}

export function findCoincidentPoints(
  points: ProjectPoint[],
  tolerance = 0.001
) {
  const coincidences: {
    first: string
    second: string
    distance: number
  }[] = []

  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const distance = Math.hypot(
        points[i].east - points[j].east,
        points[i].north - points[j].north
      )

      if (distance <= tolerance) {
        coincidences.push({
          first: points[i].name,
          second: points[j].name,
          distance,
        })
      }
    }
  }

  return coincidences
}