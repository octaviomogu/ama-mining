import type {
  MiningProject,
  ProjectPointKind,
} from '../project-engine'

import type {
  UTMPoint,
} from '../geo-engine/geometry'

import {
  validatePolygon,
} from '../geo-engine/validation'

import {
  analyzePolygon,
} from '../geo-engine/polygon'

export type Coordinate = [number, number]

export type Attributes = Record<
  string,
  string | number
>

export type ExportLayer = {
  id: string
  name: string
  type: 'POINT' | 'POLYGON'
  geometries: Coordinate[] | Coordinate[][]
  records: Attributes[]
  count: number
}

const SPECIAL_LAYERS: Record<
  ProjectPointKind,
  string
> = {
  midpoint: 'Punto_medio',
  interest: 'Punto_de_interes',
  monument: 'Hito_de_mensura',
  auxiliary: 'Auxiliar_de_mensura',
  reference: 'Referencia_geodesica',
  unknown: 'Puntos_sin_clasificar',
}

function coordinate(point: UTMPoint): Coordinate {
  if (
    !Number.isFinite(point.east) ||
    !Number.isFinite(point.north)
  ) {
    throw new Error(
      `Coordenadas incorrectas: ${point.name}`
    )
  }

  return [point.east, point.north]
}

function polygonRing(
  points: UTMPoint[]
): Coordinate[] {
  const validation = validatePolygon(points)

  if (!validation.valid) {
    throw new Error(
      validation.errors.join(' ')
    )
  }

  const result = analyzePolygon(points)

  const ring = result.vertices.map(coordinate)

  // Remove a repeated closing coordinate.

  if (
    ring.length > 1 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1]
  ) {
    ring.pop()
  }

  // ESRI exterior rings must be clockwise.

  let signedArea = 0

  const origin = ring[0]

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]

    signedArea +=
      (a[0] - origin[0]) *
      (b[1] - origin[1]) -
      (b[0] - origin[0]) *
      (a[1] - origin[1])
  }

  if (signedArea > 0) {
    ring.reverse()
  }

  ring.push([...ring[0]] as Coordinate)

  return ring
}

export function buildExportLayers(
  project: MiningProject
): ExportLayer[] {
  const layers: ExportLayer[] = []

  const perimeter = project.geometry.perimeter

  const result = analyzePolygon(perimeter)

  const ring = polygonRing(perimeter)

  layers.push({
    id: 'perimeter',
    name: 'Perimetro',
    type: 'POLYGON',
    geometries: [ring],
    records: [{
      NOMBRE: project.metadata.name,
      AREA_HA: result.hectares,
      PERIM_M: result.perimeter,
      DATUM: project.crs.datum,
      HUSO: project.crs.zone,
    }],
    count: 1,
  })

  layers.push({
    id: 'vertices',
    name: 'Vertices',
    type: 'POINT',
    geometries: result.vertices.map(coordinate),
    records: result.vertices.map((point, i) => ({
      NOMBRE: point.name,
      ORDEN: i + 1,
      ESTE: point.east,
      NORTE: point.north,
      DATUM: project.crs.datum,
      HUSO: project.crs.zone,
    })),
    count: result.vertices.length,
  })

  for (
    const kind of Object.keys(
      SPECIAL_LAYERS
    ) as ProjectPointKind[]
  ) {
    const points = project.geometry.points.filter(
      point => point.kind === kind
    )

    if (!points.length) continue

    layers.push({
      id: kind,
      name: SPECIAL_LAYERS[kind],
      type: 'POINT',
      geometries: points.map(coordinate),
      records: points.map(point => ({
        NOMBRE: point.name,
        ESTE: point.east,
        NORTE: point.north,
        TIPO: point.kind,
        DATUM: project.crs.datum,
        HUSO: project.crs.zone,
      })),
      count: points.length,
    })
  }

  const claims = project.geometry.claims

  if (claims.length > 0) {
    layers.push({
      id: 'claims',
      name: 'Pertenencias',
      type: 'POLYGON',
      geometries: claims.map(
        claim => polygonRing(claim.vertices)
      ),
      records: claims.map(claim => ({
        NOMBRE: claim.name,
        AREA_HA:
          analyzePolygon(claim.vertices).hectares,
        DATUM: project.crs.datum,
        HUSO: project.crs.zone,
      })),
      count: claims.length,
    })
  }

  return layers
}