import {
  createProject,
} from '../project-engine'

import type {
  MiningProject,
  ProjectPoint,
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

import type {
  ImportedLayer,
} from './zip-reader'

import type {
  DBFValue,
} from './dbf-reader'

type CRS = MiningProject['crs']

export type RebuildResult = {
  project: MiningProject
  warnings: string[]
  hectares: number
  perimeter: number
  vertices: number
  specialPoints: number
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

function attribute(
  layer: ImportedLayer,
  index: number,
  keys: string[]
): DBFValue {

  const record =
    layer.attributes?.records[index]

  if (!record || record.deleted) {
    return null
  }

  for (const key of keys) {

    const match = Object.entries(
      record.attributes
    ).find(
      ([name]) =>
        normalize(name) === normalize(key)
    )

    if (
      match &&
      match[1] !== null &&
      match[1] !== ''
    ) {
      return match[1]
    }
  }

  return null
}

function featureName(
  layer: ImportedLayer,
  index: number,
  fallback: string
): string {

  const value = attribute(
    layer,
    index,
    [
      'NOMBRE',
      'NAME',
      'VERTICE',
      'PUNTO',
      'ETIQUETA',
      'LABEL',
    ]
  )

  return value === null
    ? fallback
    : String(value)
}

function isDeleted(
  layer: ImportedLayer,
  index: number
) {
  return Boolean(
    layer.attributes?.records[index]?.deleted
  )
}

export function isVertexLayer(
  layer: ImportedLayer
) {

  const name = normalize(layer.name)

  return (
    layer.geometry.shapeType === 1 &&
    (
      name.includes('VERTICE') ||
      name.includes('VERTEX')
    )
  )
}

function classify(
  value: string
): ProjectPointKind {

  const name = normalize(value)

  if (
    name === 'PM' ||
    name.includes('PUNTOMEDIO')
  ) {
    return 'midpoint'
  }

  if (
    name === 'PI' ||
    name.includes('PUNTODEINTERES')
  ) {
    return 'interest'
  }

  if (
    name.startsWith('AUX') ||
    name.includes('AUXILIAR')
  ) {
    return 'auxiliary'
  }

  if (
    name === 'HM' ||
    name.includes('HITO')
  ) {
    return 'monument'
  }

  if (
    name.includes('IGM') ||
    name.includes('ASTRO') ||
    name.includes('REFERENCIA')
  ) {
    return 'reference'
  }

  return 'unknown'
}

export function perimeterCandidates(
  layers: ImportedLayer[]
) {

  return layers.filter(layer => {

    const active =
      layer.geometry.features.filter(
        (feature, index) =>
          feature.type !== 'NULL' &&
          !isDeleted(layer, index)
      )

    return (
      layer.geometry.shapeType === 5 &&
      active.length === 1 &&
      active[0].parts.length === 1
    )
  })
}

export function rebuildProject(
  layers: ImportedLayer[],
  perimeterPath: string,
  projectName: string,
  crs: CRS,
  sourceName: string
): RebuildResult {

  const warnings: string[] = []

  if (!projectName.trim()) {
    throw new Error(
      'Ingrese el nombre del proyecto.'
    )
  }

  const selected =
    perimeterCandidates(layers).find(
      layer => layer.path === perimeterPath
    )

  if (!selected) {
    throw new Error(
      'Seleccione un perimetro simple valido.'
    )
  }

  for (const layer of layers) {

    if (
      layer.detectedCRS &&
      (
        layer.detectedCRS.crs.datum !== crs.datum ||
        layer.detectedCRS.crs.zone !== crs.zone
      )
    ) {
      throw new Error(
        `Sistema de referencia diferente: ${layer.name}`
      )
    }

    if (!layer.detectedCRS) {
      warnings.push(
        `CRS no reconocido en ${layer.name}. Requiere confirmacion.`
      )
    }

    for (const warning of layer.warnings) {
      warnings.push(
        `${layer.name}: ${warning}`
      )
    }
  }

  const feature =
    selected.geometry.features.find(
      (item, index) =>
        item.type === 'POLYGON' &&
        !isDeleted(selected, index)
    )!

  const ring =
    feature.parts[0].slice(0, -1)

  const namedVertices: UTMPoint[] = []

  for (const layer of layers) {

    if (!isVertexLayer(layer)) continue

    layer.geometry.features.forEach(
      (item, index) => {

        if (
          item.type !== 'POINT' ||
          isDeleted(layer, index)
        ) {
          return
        }

        const [east, north] =
          item.parts[0][0]

        namedVertices.push({
          name: featureName(
            layer,
            index,
            `V${index + 1}`
          ),
          east,
          north,
        })
      }
    )
  }

  const vertices: UTMPoint[] =
    ring.map(([east, north], index) => {

      const matches =
        namedVertices.filter(point =>
          Math.hypot(
            point.east - east,
            point.north - north
          ) <= 0.001
        )

      if (matches.length > 1) {
        warnings.push(
          `Multiples nombres para el vertice ${index + 1}.`
        )
      }

      return {
        name:
          matches.length === 1
            ? matches[0].name
            : `L${index + 1}`,
        east,
        north,
      }
    })

  const validation =
    validatePolygon(vertices)

  if (!validation.valid) {
    throw new Error(
      validation.errors.join(' | ')
    )
  }

  warnings.push(...validation.warnings)

  const result =
    analyzePolygon(vertices)

  const points: ProjectPoint[] = []

  for (const layer of layers) {

    if (
      layer.geometry.shapeType !== 1 ||
      isVertexLayer(layer)
    ) {
      continue
    }

    layer.geometry.features.forEach(
      (item, index) => {

        if (
          item.type !== 'POINT' ||
          isDeleted(layer, index)
        ) {
          return
        }

        const [east, north] =
          item.parts[0][0]

        const name = featureName(
          layer,
          index,
          `${layer.name}_${index + 1}`
        )

        const nameKind =
          classify(name)

        const layerKind =
          classify(layer.name)

        const kind =
          nameKind !== 'unknown'
            ? nameKind
            : layerKind

        points.push({
          id: crypto.randomUUID(),
          name,
          east,
          north,
          kind,
          description:
            `Importado desde ${layer.name}`,
        })
      }
    )
  }

  const otherPolygons =
    layers.filter(layer =>
      layer.geometry.shapeType === 5 &&
      layer.path !== perimeterPath
    )

  for (const layer of otherPolygons) {
    warnings.push(
      `Capa poligonal adicional no incorporada: ${layer.name}`
    )
  }

  const project = createProject()

  project.metadata.name =
    projectName.trim()

  project.crs = { ...crs }

  project.geometry.perimeter =
    vertices

  project.geometry.points =
    points

  project.sources.push({
    name: sourceName,
    importedAt: new Date().toISOString(),
  })

  project.notes = [
    'Proyecto reconstruido desde Shapefile.',
    'Coordenadas originales conservadas.',
    ...warnings,
  ].join('\n')

  return {
    project,
    warnings,
    hectares: result.hectares,
    perimeter: result.perimeter,
    vertices: vertices.length,
    specialPoints: points.length,
  }
}