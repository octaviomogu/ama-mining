import proj4 from 'proj4'

import type {
  MiningProject,
} from '../project-engine'

import type {
  UTMPoint,
} from '../geo-engine/geometry'

type CRS = MiningProject['crs']

export type MapOperation =
  | 'standard'
  | 'psad56-south'

export type GeographicPoint = {
  lat: number
  lng: number
}

export function getProjection(
  crs: CRS,
  operation: MapOperation = 'standard'
) {
  const zone =
    crs.zone === '18S' ? 18 : 19

  const base =
    `+proj=utm +zone=${zone} +south`

  const suffix =
    '+units=m +no_defs'

  if (crs.datum === 'WGS84') {
    return {
      definition:
        `${base} +datum=WGS84 ${suffix}`,
      label: 'WGS84 UTM',
      approximate: false,
    }
  }

  if (crs.datum === 'PSAD56') {
    const regional =
      operation === 'psad56-south'

    const parameters = regional
      ? '-352,403,-287'
      : '-288,175,-376'

    return {
      definition:
        `${base} +ellps=intl ` +
        `+towgs84=${parameters} ${suffix}`,

      label: regional
        ? 'PSAD56 regional - sur de Chile'
        : 'PSAD56 transformacion general',

      approximate: true,
    }
  }

  if (crs.datum === 'SAD69') {
    return {
      definition:
        `${base} +ellps=aust_SA ` +
        '+towgs84=-57,1,-41 ' +
        suffix,

      label: 'SAD69 transformacion general',

      approximate: true,
    }
  }

  throw new Error(
    'Sistema de referencia incompatible.'
  )
}

export function toGeographic(
  point: UTMPoint,
  crs: CRS,
  operation: MapOperation = 'standard'
): GeographicPoint {

  if (
    !Number.isFinite(point.east) ||
    !Number.isFinite(point.north)
  ) {
    throw new Error(
      `Coordenadas invalidas: ${point.name}`
    )
  }

  const projection = getProjection(
    crs,
    operation
  )

  const [lng, lat] = proj4(
    projection.definition,
    'EPSG:4326',
    [point.east, point.north]
  )

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 85.05112878 ||
    Math.abs(lng) > 180
  ) {
    throw new Error(
      'Resultado geografico fuera de rango.'
    )
  }

  return { lat, lng }
}

export function projectToMap(
  project: MiningProject,
  operation: MapOperation = 'standard'
) {
  const convert = <T extends UTMPoint>(point: T): T & GeographicPoint => ({
    ...point,
    ...toGeographic(
      point,
      project.crs,
      operation
    ),
  })

  return {
    perimeter:
      project.geometry.perimeter.map(convert),

    points:
      project.geometry.points.map(convert),

    claims:
      project.geometry.claims.map(claim => ({
        ...claim,
        vertices: claim.vertices.map(convert),
      })),

    projection:
      getProjection(project.crs, operation),
  }
}

export function fromGeographic(
  point: GeographicPoint,
  crs: CRS,
  operation: MapOperation = 'standard'
): UTMPoint {

  if (
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    point.lat < -80 ||
    point.lat > 0 ||
    Math.abs(point.lng) > 180
  ) {
    throw new Error(
      'Punto fuera del dominio UTM sur.'
    )
  }

  const projection = getProjection(
    crs,
    operation
  )

  const [east, north] = proj4(
    'EPSG:4326',
    projection.definition,
    [point.lng, point.lat]
  )

  if (
    !Number.isFinite(east) ||
    !Number.isFinite(north) ||
    east < 100000 ||
    east > 900000 ||
    north < 0 ||
    north > 10000000
  ) {
    throw new Error(
      'Punto fuera del rango UTM admitido.'
    )
  }

  return {
    name: 'Punto consultado',
    east,
    north,
  }
}