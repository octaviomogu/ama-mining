import JSZip from 'jszip'
import { readDBF } from './dbf-reader'
import type { DBFDocument } from './dbf-reader'
import { validateSHX } from './shx-validator'

import { readSHP } from './reader'

import type {
  SHPDocument,
} from './reader'

import { detectCRS } from './crs'

import type {
  DetectedCRS,
} from './crs'

export type ImportedLayer = {
  name: string
  path: string
  geometry: SHPDocument
  projection: string
  detectedCRS: DetectedCRS | null
  attributes: DBFDocument | null
  shxValidated: boolean
  hasDBF: boolean
  hasSHX: boolean
  encoding: string
  warnings: string[]
}

export async function readSHPZip(
  file: File
): Promise<ImportedLayer[]> {

  if (!file.name.toLowerCase().endsWith('.zip')) {
    throw new Error(
      'Seleccione un archivo ZIP.'
    )
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error(
      'El archivo supera el limite de 25 MB.'
    )
  }

  const zip = await JSZip.loadAsync(
    await file.arrayBuffer()
  )

  const files = Object.values(zip.files)
    .filter(entry => !entry.dir)

  if (files.length > 250) {
    throw new Error(
      'El ZIP contiene demasiados archivos.'
    )
  }

  const index = new Map<
    string,
    typeof files[number]
  >()

  for (const entry of files) {

    const key = entry.name.toLowerCase()

    if (index.has(key)) {
      throw new Error(
        'Existen nombres de archivo duplicados.'
      )
    }

    index.set(key, entry)
  }

  const layers: ImportedLayer[] = []

  for (const entry of files) {

    if (
      !entry.name.toLowerCase().endsWith('.shp')
    ) {
      continue
    }

    const base =
      entry.name.slice(0, -4)

    const key =
      base.toLowerCase()

    const name =
      base.split('/').pop() || base

    const prj =
      index.get(key + '.prj')

    const dbf =
      index.get(key + '.dbf')

    const shx =
      index.get(key + '.shx')

    const cpg =
      index.get(key + '.cpg')

    const bytes =
      await entry.async('uint8array')

    if (bytes.byteLength > 50 * 1024 * 1024) {
      throw new Error(
        `Capa demasiado grande: ${name}`
      )
    }

    const geometry =
      readSHP(bytes)

    const projection =
      prj ? await prj.async('string') : ''

    const detectedCRS =
      projection ? detectCRS(projection) : null

    const encoding =
      cpg ? (await cpg.async('string')).trim() : ''

    const warnings: string[] = []

    let attributes: DBFDocument | null = null

    let shxValidated = false

    if (dbf) {

      const dbfBytes =
        await dbf.async('uint8array')

      if (dbfBytes.byteLength > 50 * 1024 * 1024) {
        throw new Error(
          `DBF demasiado grande: ${name}`
        )
      }

      attributes = readDBF(
        dbfBytes,
        encoding
      )

      if (
        attributes.records.length !==
          geometry.features.length
      ) {
        throw new Error(
          `Cantidad de registros SHP/DBF inconsistente: ${name}`
        )
      }

      if (!encoding) {
        warnings.push(
          'CPG ausente: codificacion Windows-1252 asumida.'
        )
      }

      if (
        attributes.records.some(
          record => record.deleted
        )
      ) {
        warnings.push(
          'Existen registros DBF eliminados.'
        )
      }
    }

    if (shx) {

      const shxBytes =
        await shx.async('uint8array')

      if (shxBytes.byteLength > 50 * 1024 * 1024) {
        throw new Error(
          `SHX demasiado grande: ${name}`
        )
      }

      const validation = validateSHX(
        bytes,
        shxBytes
      )

      if (
        validation.records !==
          geometry.features.length
      ) {
        throw new Error(
          `Cantidad de registros SHP/SHX inconsistente: ${name}`
        )
      }

      shxValidated = true
    }

    if (!dbf) {
      warnings.push('Archivo DBF ausente.')
    }

    if (!shx) {
      warnings.push('Archivo SHX ausente.')
    }

    if (!prj) {
      warnings.push('Archivo PRJ ausente.')
    }

    if (!detectedCRS) {
      warnings.push(
        'Sistema de referencia no identificado.'
      )
    }

    if (
      geometry.features.some(
        feature => feature.parts.length > 1
      )
    ) {
      warnings.push(
        'Geometria con multiples anillos o partes.'
      )
    }

    layers.push({
      name,
      path: entry.name,
      geometry,
      projection,
      detectedCRS,
      attributes,
      shxValidated,
      hasDBF: Boolean(dbf),
      hasSHX: Boolean(shx),
      encoding,
      warnings,
    })
  }

  if (!layers.length) {
    throw new Error(
      'No se encontraron archivos SHP.'
    )
  }

  return layers
}