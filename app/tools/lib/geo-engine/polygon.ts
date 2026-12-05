import {
  distance,
  azimuth,
  polygonArea,
  polygonPerimeter,
} from './geometry'

import type { UTMPoint } from './geometry'

export interface PolygonBounds {
  minEast: number
  maxEast: number
  minNorth: number
  maxNorth: number
  width: number
  height: number
}

export function getBounds(points: UTMPoint[]): PolygonBounds {
  if (!points.length) {
    throw new Error('No existen vertices.')
  }

  const east = points.map(p => p.east)
  const north = points.map(p => p.north)

  const minEast = Math.min(...east)
  const maxEast = Math.max(...east)
  const minNorth = Math.min(...north)
  const maxNorth = Math.max(...north)

  return {
    minEast,
    maxEast,
    minNorth,
    maxNorth,
    width: maxEast - minEast,
    height: maxNorth - minNorth,
  }
}

export function normalizePolygon(
  points: UTMPoint[]
): UTMPoint[] {
  const vertices = points.map(p => ({ ...p }))

  if (vertices.length > 1) {
    const first = vertices[0]
    const last = vertices[vertices.length - 1]

    if (
      first.east === last.east &&
      first.north === last.north
    ) {
      vertices.pop()
    }
  }

  return vertices.map((p, i) => ({
    ...p,
    name: p.name || `V${i + 1}`,
  }))
}

export function polygonCentroid(
  points: UTMPoint[]
): UTMPoint {
  const origin = points[0]

  let crossSum = 0
  let eastSum = 0
  let northSum = 0

  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]

    const ax = a.east - origin.east
    const ay = a.north - origin.north
    const bx = b.east - origin.east
    const by = b.north - origin.north

    const cross = ax * by - bx * ay

    crossSum += cross
    eastSum += (ax + bx) * cross
    northSum += (ay + by) * cross
  }

  if (Math.abs(crossSum) < 1e-9) {
    throw new Error('Poligono degenerado.')
  }

  return {
    name: 'CENTROIDE',
    east: origin.east + eastSum / (3 * crossSum),
    north: origin.north + northSum / (3 * crossSum),
  }
}

export function signedArea(points: UTMPoint[]): number {
  if (points.length < 3) return 0

  const origin = points[0]
  let sum = 0

  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]

    sum +=
      (a.east - origin.east) *
      (b.north - origin.north) -
      (b.east - origin.east) *
      (a.north - origin.north)
  }

  return sum / 2
}

export function analyzePolygon(input: UTMPoint[]) {
  const vertices = normalizePolygon(input)

  if (vertices.length < 3) {
    throw new Error('Se requieren al menos tres vertices.')
  }

  if (
    vertices.some(p =>
      !Number.isFinite(p.east) ||
      !Number.isFinite(p.north)
    )
  ) {
    throw new Error('Coordenadas no validas.')
  }

  const area = polygonArea(vertices)

  if (area <= 0) {
    throw new Error('La superficie debe ser positiva.')
  }

  const sides = vertices.map((point, i) => {
    const next = vertices[(i + 1) % vertices.length]

    return {
      from: point.name,
      to: next.name,
      distance: distance(point, next),
      azimuth: azimuth(point, next),
    }
  })

  return {
    vertices,
    sides,
    area,
    hectares: area / 10000,
    perimeter: polygonPerimeter(vertices),
    centroid: polygonCentroid(vertices),
    bounds: getBounds(vertices),
    orientation:
      signedArea(vertices) < 0
        ? 'clockwise'
        : 'counterclockwise',
  }
}