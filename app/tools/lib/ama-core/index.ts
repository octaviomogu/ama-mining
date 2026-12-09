import type { MiningProject } from '../project-engine'

import { parseProject } from '../project-engine'
import { analyzePolygon } from '../geo-engine/polygon'
import { validatePolygon } from '../geo-engine/validation'
import { inspectProjectIntegrity } from '../integrity-engine'
import { evaluateConcession } from '../regulatory-engine'
import { projectToMap } from '../map-engine/projection'
import type { MapOperation } from '../map-engine/projection'
import { buildExportLayers } from '../shp-engine/layers'
import { getPlanBounds } from '../plan-engine/scale'

export type EngineResult<T> =
  | {
      status: 'ready'
      data: T
    }
  | {
      status: 'error'
      error: string
    }

export type GeneratedProject = {
  id: string
  generatedAt: string
  fingerprint: string
  project: MiningProject

  geometry: ReturnType<typeof analyzePolygon>
  validation: ReturnType<typeof validatePolygon>

  integrity: EngineResult<
    ReturnType<typeof inspectProjectIntegrity>
  >

  regulatory: EngineResult<
    ReturnType<typeof evaluateConcession>
  >

  map: EngineResult<
    ReturnType<typeof projectToMap>
  >

  shapefile: EngineResult<
    ReturnType<typeof buildExportLayers>
  >

  plan: EngineResult<
    ReturnType<typeof getPlanBounds>
  >

  mapOperation: MapOperation
}

function runEngine<T>(
  execute: () => T
): EngineResult<T> {

  try {
    return {
      status: 'ready',
      data: execute(),
    }
  } catch (error) {
    return {
      status: 'error',
      error: error instanceof Error
        ? error.message
        : 'Error desconocido del motor.',
    }
  }
}

export function projectFingerprint(
  project: MiningProject
): string {

  return JSON.stringify({
    id: project.id,
    metadata: project.metadata,
    classification: project.classification,
    crs: project.crs,
    geometry: project.geometry,
    sources: project.sources,
    notes: project.notes,
  })
}

export function generateProject(
  input: MiningProject,
  mapOperation: MapOperation = 'standard'
): GeneratedProject {

  // Independent snapshot of the input project.

  const project = parseProject(
    JSON.stringify(input)
  )

  if (!project.metadata.name.trim()) {
    throw new Error(
      'Debe indicar el nombre del proyecto.'
    )
  }

  const validation = validatePolygon(
    project.geometry.perimeter
  )

  if (!validation.valid) {
    throw new Error(
      validation.errors.join(' | ')
    )
  }

  const geometry = analyzePolygon(
    project.geometry.perimeter
  )

  project.geometry.perimeter =
    geometry.vertices.map(point => ({
      ...point,
    }))

  const mode =
    project.classification?.mode ?? 'unknown'

  const integrity = runEngine(
    () => inspectProjectIntegrity(project)
  )

  const regulatory = runEngine(
    () => evaluateConcession(
      mode,
      project.geometry.perimeter,
      project.geometry.claims
    )
  )

  const map = runEngine(
    () => projectToMap(
      project,
      mapOperation
    )
  )

  const shapefile = runEngine(() => {

    if (
      integrity.status !== 'ready' ||
      !integrity.data.valid
    ) {
      throw new Error(
        'Revise la integridad antes de preparar las capas.'
      )
    }

    if (mode === 'unknown') {
      throw new Error(
        'Debe definir el tipo de concesion.'
      )
    }

    if (
      mode === 'exploitation-group' &&
      project.geometry.claims.length < 2
    ) {
      throw new Error(
        'El grupo requiere sus pertenencias individuales.'
      )
    }

    return buildExportLayers(project)
  })

  const plan = runEngine(
    () => getPlanBounds([
      ...project.geometry.perimeter,
      ...project.geometry.points,
      ...project.geometry.claims.flatMap(
        claim => claim.vertices
      ),
    ])
  )

  return {
    id: crypto.randomUUID(),
    generatedAt: new Date().toISOString(),

    fingerprint: projectFingerprint(input),

    project,
    geometry,
    validation,
    integrity,
    regulatory,
    map,
    shapefile,
    plan,
    mapOperation,
  }
}

export function isGenerationCurrent(
  generated: GeneratedProject,
  project: MiningProject,
  mapOperation: MapOperation = 'standard'
): boolean {

  return (
    generated.fingerprint ===
      projectFingerprint(project) &&
    generated.mapOperation === mapOperation
  )
}