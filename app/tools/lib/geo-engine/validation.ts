import type { UTMPoint } from './geometry'
import { polygonArea } from './geometry'
import { normalizePolygon } from './polygon'

const EPS = 1e-7

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

function samePoint(a: UTMPoint, b: UTMPoint): boolean {
  return Math.hypot(
    a.east - b.east,
    a.north - b.north
  ) <= EPS
}

function orientation(
  a: UTMPoint,
  b: UTMPoint,
  c: UTMPoint
): number {
  const cross =
    (b.east - a.east) * (c.north - a.north) -
    (b.north - a.north) * (c.east - a.east)

  if (Math.abs(cross) <= EPS) return 0

  return cross > 0 ? 1 : -1
}

function onSegment(
  a: UTMPoint,
  b: UTMPoint,
  p: UTMPoint
): boolean {
  return (
    orientation(a, b, p) === 0 &&
    p.east >= Math.min(a.east, b.east) - EPS &&
    p.east <= Math.max(a.east, b.east) + EPS &&
    p.north >= Math.min(a.north, b.north) - EPS &&
    p.north <= Math.max(a.north, b.north) + EPS
  )
}

export function segmentsIntersect(
  a: UTMPoint,
  b: UTMPoint,
  c: UTMPoint,
  d: UTMPoint
): boolean {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)

  if (o1 * o2 < 0 && o3 * o4 < 0) return true

  if (o1 === 0 && onSegment(a, b, c)) return true
  if (o2 === 0 && onSegment(a, b, d)) return true
  if (o3 === 0 && onSegment(c, d, a)) return true
  if (o4 === 0 && onSegment(c, d, b)) return true

  return false
}

export function validatePolygon(
  input: UTMPoint[]
): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const points = normalizePolygon(input)
  const n = points.length

  if (n < 3) {
    errors.push('Se requieren al menos tres vertices.')
  }

  if (points.some(p =>
    !Number.isFinite(p.east) ||
    !Number.isFinite(p.north)
  )) {
    errors.push('Existen coordenadas no numericas.')

    return {
      valid: false,
      errors,
      warnings,
    }
  }

  for (const p of points) {
    if (
      p.east < 100000 ||
      p.east > 900000 ||
      p.north < 0 ||
      p.north > 10000000
    ) {
      warnings.push(
        `${p.name}: fuera del rango UTM convencional.`
      )
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (samePoint(points[i], points[j])) {
        errors.push(
          `Vertices duplicados: ${points[i].name} y ${points[j].name}.`
        )
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    const c = points[(i + 2) % n]

    if (
      n >= 3 &&
      orientation(a, b, c) === 0 &&
      (
        onSegment(a, b, c) ||
        onSegment(b, c, a)
      )
    ) {
      errors.push(
        `Retroceso o solapamiento en ${a.name}-${b.name}-${c.name}.`
      )
    }

    for (let j = i + 1; j < n; j++) {
      if (
        j === i + 1 ||
        (i === 0 && j === n - 1)
      ) continue

      const d = points[j]
      const e = points[(j + 1) % n]

      if (segmentsIntersect(a, b, d, e)) {
        errors.push(
          `Interseccion entre ${a.name}-${b.name} y ${d.name}-${e.name}.`
        )
      }
    }
  }

  if (polygonArea(points) <= EPS) {
    errors.push('Superficie nula o degenerada.')
  }

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
  }
}