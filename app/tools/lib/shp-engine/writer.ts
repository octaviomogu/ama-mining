import { inspectProjectIntegrity } from '../integrity-engine'
import { assertDesignerProject, isDesignerProject } from '../claim-designer/design'
import JSZip from 'jszip'

import type {
  MiningProject,
} from '../project-engine'

import {
  getCRSDefinition,
} from './crs'

import {
  buildExportLayers,
} from './layers'

import type {
  ExportLayer,
} from './layers'

type BinaryFile =
  ArrayBuffer | ArrayBufferView

type ShpFiles = {
  shp: BinaryFile
  shx: BinaryFile
  dbf: BinaryFile
}

type ShpWriter = {
  write: (
    records: Record<string, string | number>[],
    type: string,
    geometries: unknown[],
    callback: (
      error: unknown,
      files: ShpFiles
    ) => void
  ) => void
}

function toBytes(
  value: BinaryFile
): Uint8Array<ArrayBuffer> {
  if (ArrayBuffer.isView(value)) {
    const bytes = new Uint8Array(
      value.buffer,
      value.byteOffset,
      value.byteLength
    )

    return Uint8Array.from(bytes)
  }

  return Uint8Array.from(
    new Uint8Array(value)
  )
}

function safeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '_')
    .slice(0, 120)
}

function safeFilename(value: string): string {
  return safeText(value)
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Proyecto'
}

async function writeLayer(
  writer: ShpWriter,
  layer: ExportLayer
): Promise<ShpFiles> {
  const records = layer.records.map(record =>
    Object.fromEntries(
      Object.entries(record).map(
        ([key, value]) => [
          key,
          typeof value === 'string'
            ? safeText(value)
            : value,
        ]
      )
    )
  )

  return new Promise((resolve, reject) => {
    try {
      writer.write(
        records,
        layer.type,
        layer.type === 'POLYGON'
          ? layer.geometries.map(ring => [ring])
          : layer.geometries,
        (error, files) => {
          if (error) {
            reject(error)
            return
          }

          if (
            !files?.shp ||
            !files?.shx ||
            !files?.dbf
          ) {
            reject(
              new Error(
                `Capa incompleta: ${layer.name}`
              )
            )
            return
          }

          resolve(files)
        }
      )
    } catch (error) {
      reject(error)
    }
  })
}

function validateBinary(
  shp: Uint8Array,
  shx: Uint8Array,
  dbf: Uint8Array,
  layer: ExportLayer
) {
  if (
    shp.byteLength < 100 ||
    shx.byteLength < 100 ||
    dbf.byteLength < 32
  ) {
    throw new Error(
      `Archivos binarios incompletos: ${layer.name}`
    )
  }

  const shpHeader = new DataView(
    shp.buffer,
    shp.byteOffset,
    shp.byteLength
  )

  const shxHeader = new DataView(
    shx.buffer,
    shx.byteOffset,
    shx.byteLength
  )

  const dbfHeader = new DataView(
    dbf.buffer,
    dbf.byteOffset,
    dbf.byteLength
  )

  const expectedType =
    layer.type === 'POINT' ? 1 : 5

  if (
    shpHeader.getInt32(0, false) !== 9994 ||
    shxHeader.getInt32(0, false) !== 9994
  ) {
    throw new Error(
      `Cabecera SHP/SHX incorrecta: ${layer.name}`
    )
  }

  if (
    shpHeader.getInt32(32, true) !== expectedType ||
    shxHeader.getInt32(32, true) !== expectedType
  ) {
    throw new Error(
      `Tipo geometrico incorrecto: ${layer.name}`
    )
  }

  if (
    shpHeader.getInt32(24, false) * 2 !==
      shp.byteLength ||
    shxHeader.getInt32(24, false) * 2 !==
      shx.byteLength
  ) {
    throw new Error(
      `Longitud binaria incorrecta: ${layer.name}`
    )
  }

  if (layer.type === 'POLYGON') {
    let offset = 100
    let featureIndex = 0

    while (offset < shp.byteLength) {
      if (offset + 52 > shp.byteLength) {
        throw new Error('Registro poligonal incompleto.')
      }

      const contentLength =
        shpHeader.getInt32(offset + 4, false) * 2

      const end = offset + 8 + contentLength

      if (
        contentLength < 48 ||
        end > shp.byteLength
      ) {
        throw new Error('Longitud poligonal invalida.')
      }

      const shapeType =
        shpHeader.getInt32(offset + 8, true)

      const numParts =
        shpHeader.getInt32(offset + 44, true)

      const numPoints =
        shpHeader.getInt32(offset + 48, true)

      const expectedRing =
        layer.geometries[featureIndex]

      if (
        shapeType !== 5 ||
        numParts !== 1 ||
        numPoints < 4 ||
        !expectedRing ||
        numPoints !== expectedRing.length
      ) {
        throw new Error(
          'Estructura interna del poligono invalida.'
        )
      }

      const expectedLength =
        44 + 4 * numParts + 16 * numPoints

      if (contentLength !== expectedLength) {
        throw new Error(
          'Longitud del anillo poligonal incorrecta.'
        )
      }

      const firstPart =
        shpHeader.getInt32(offset + 52, true)

      if (firstPart !== 0) {
        throw new Error(
          'Indice inicial del anillo incorrecto.'
        )
      }

      const firstPoint = offset + 56

      const lastPoint =
        firstPoint + (numPoints - 1) * 16

      const firstX =
        shpHeader.getFloat64(firstPoint, true)

      const firstY =
        shpHeader.getFloat64(firstPoint + 8, true)

      const lastX =
        shpHeader.getFloat64(lastPoint, true)

      const lastY =
        shpHeader.getFloat64(lastPoint + 8, true)

      if (
        firstX !== lastX ||
        firstY !== lastY
      ) {
        throw new Error(
          'El anillo poligonal no esta cerrado.'
        )
      }

      featureIndex++
      offset = end
    }

    if (featureIndex !== layer.count) {
      throw new Error(
        'Cantidad de poligonos inconsistente.'
      )
    }
  }

  if (layer.type === 'POLYGON') {
    let offset = 100
    let featureIndex = 0

    while (offset < shp.byteLength) {
      if (offset + 52 > shp.byteLength) {
        throw new Error('Registro poligonal incompleto.')
      }

      const contentLength =
        shpHeader.getInt32(offset + 4, false) * 2

      const end = offset + 8 + contentLength

      if (
        contentLength < 48 ||
        end > shp.byteLength
      ) {
        throw new Error('Longitud poligonal invalida.')
      }

      const shapeType =
        shpHeader.getInt32(offset + 8, true)

      const numParts =
        shpHeader.getInt32(offset + 44, true)

      const numPoints =
        shpHeader.getInt32(offset + 48, true)

      const expectedRing =
        layer.geometries[featureIndex]

      if (
        shapeType !== 5 ||
        numParts !== 1 ||
        numPoints < 4 ||
        !expectedRing ||
        numPoints !== expectedRing.length
      ) {
        throw new Error(
          'Estructura interna del poligono invalida.'
        )
      }

      const expectedLength =
        44 + 4 * numParts + 16 * numPoints

      if (contentLength !== expectedLength) {
        throw new Error(
          'Longitud del anillo poligonal incorrecta.'
        )
      }

      const firstPart =
        shpHeader.getInt32(offset + 52, true)

      if (firstPart !== 0) {
        throw new Error(
          'Indice inicial del anillo incorrecto.'
        )
      }

      const firstPoint = offset + 56

      const lastPoint =
        firstPoint + (numPoints - 1) * 16

      const firstX =
        shpHeader.getFloat64(firstPoint, true)

      const firstY =
        shpHeader.getFloat64(firstPoint + 8, true)

      const lastX =
        shpHeader.getFloat64(lastPoint, true)

      const lastY =
        shpHeader.getFloat64(lastPoint + 8, true)

      if (
        firstX !== lastX ||
        firstY !== lastY
      ) {
        throw new Error(
          'El anillo poligonal no esta cerrado.'
        )
      }

      featureIndex++
      offset = end
    }

    if (featureIndex !== layer.count) {
      throw new Error(
        'Cantidad de poligonos inconsistente.'
      )
    }
  }

  const indexCount =
    (shx.byteLength - 100) / 8

  const recordCount =
    dbfHeader.getUint32(4, true)

  if (
    indexCount !== layer.count ||
    recordCount !== layer.count
  ) {
    throw new Error(
      `Cantidad de registros inconsistente: ${layer.name}`
    )
  }
}

export async function exportProjectSHP(
  project: MiningProject,
  selectedIds: string[],
  beforeDownload?: () => void
) {

  const cartographicDraft = isDesignerProject(project)
  if (cartographicDraft) assertDesignerProject(project)
  const integrity = inspectProjectIntegrity(project)

  if (!integrity.valid) {
    throw new Error(
      'Exportacion bloqueada: ' +
      integrity.issues.map(issue => issue.message).join(' | ')
    )
  }

  const mode = project.classification?.mode ?? 'unknown'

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

  if (
    (mode === 'exploration' &&
      project.metadata.concessionType !== 'exploration') ||
    (mode !== 'exploration' &&
      project.metadata.concessionType !== 'exploitation')
  ) {
    throw new Error(
      'Clasificacion minera inconsistente.'
    )
  }

  const imported = await import('@mapbox/shp-write')

  const writer = (
    typeof imported.write === 'function'
      ? imported
      : imported.default
  ) as unknown as ShpWriter

  if (typeof writer?.write !== 'function') {
    throw new Error(
      'La API de escritura SHP no esta disponible.'
    )
  }

  const crs = getCRSDefinition(project.crs)

  const layers = buildExportLayers(project)
    .filter(layer =>
      selectedIds.includes(layer.id)
    )

  if (!layers.length) {
    throw new Error(
      'Debe seleccionar al menos una capa.'
    )
  }

  const zip = new JSZip()

  const projectName = safeFilename(
    project.metadata.name
  )

  for (const layer of layers) {
    const files = await writeLayer(
      writer,
      layer
    )

    const shp = toBytes(files.shp)
    const shx = toBytes(files.shx)
    const dbf = toBytes(files.dbf)

    validateBinary(
      shp,
      shx,
      dbf,
      layer
    )

    const folder = zip.folder(layer.name)

    if (!folder) {
      throw new Error(
        `No se pudo crear la carpeta ${layer.name}`
      )
    }

    folder.file(`${layer.name}.shp`, shp)
    folder.file(`${layer.name}.shx`, shx)
    folder.file(`${layer.name}.dbf`, dbf)
    folder.file(`${layer.name}.prj`, crs.wkt)
    folder.file(`${layer.name}.cpg`, 'UTF-8')
  }

  const manifest = {
    generator: 'AMA Mining Studio',
    version: 'SHP Studio 0.1',
    project: project.metadata.name,
    projectId: project.id,
    generatedAt: new Date().toISOString(),

    crs: {
      datum: project.crs.datum,
      zone: project.crs.zone,
      epsg: crs.epsg,
    },

    coordinateTransformation: false,
    ...(cartographicDraft ? {designStatus:'PRELIMINARY_CARTOGRAPHIC_DESIGN',designSource:'AMA Claim Designer',historicalDatumTransformationApproximate:true} : {}),

    layers: layers.map(layer => ({
      name: layer.name,
      type: layer.type,
      features: layer.count,
      files: 5,
    })),

    validation: 'Preliminary binary validation',

    attributeEncoding:
      'ASCII subset of UTF-8',

    disclaimer:
      cartographicDraft ? 'Preliminary cartographic proposal only. Not an official mensura or a constituted concession. Requires professional and regulatory validation.' : 'Requires professional and regulatory validation.',
  }

  zip.file(
    'AMA_manifest.json',
    JSON.stringify(manifest, null, 2)
  )

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: {
      level: 6,
    },
  })

  beforeDownload?.()
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = url
  link.download = `${projectName}${cartographicDraft ? '_BORRADOR' : ''}_SHP.zip`

  link.click()

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  )

  return {
    filename: `${projectName}${cartographicDraft ? '_BORRADOR' : ''}_SHP.zip`,
    layers: layers.length,
    features: layers.reduce(
      (total, layer) => total + layer.count,
      0
    ),
    files: layers.length * 5 + 1,
    bytes: blob.size,
    epsg: crs.epsg,
  }
}
