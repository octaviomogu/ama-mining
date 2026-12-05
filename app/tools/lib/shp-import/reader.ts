export type Coordinate = [number, number]

export type SHPFeature = {
  recordNumber: number
  type: 'POINT' | 'POLYGON' | 'NULL'
  parts: Coordinate[][]
}

export type SHPDocument = {
  shapeType: number
  features: SHPFeature[]
}

export function readSHP(
  bytes: Uint8Array
): SHPDocument {

  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength
  )

  if (bytes.byteLength < 100) {
    throw new Error('Cabecera SHP incompleta.')
  }

  if (view.getInt32(0, false) !== 9994) {
    throw new Error('Firma Shapefile invalida.')
  }

  if (view.getInt32(28, true) !== 1000) {
    throw new Error('Version Shapefile incompatible.')
  }

  const declaredLength =
    view.getInt32(24, false) * 2

  if (declaredLength !== bytes.byteLength) {
    throw new Error('Longitud SHP inconsistente.')
  }

  const shapeType =
    view.getInt32(32, true)

  if (![1, 5].includes(shapeType)) {
    throw new Error(
      `Tipo geometrico no soportado: ${shapeType}`
    )
  }

  const features: SHPFeature[] = []

  let offset = 100

  function coordinate(
    position: number
  ): Coordinate {

    const east =
      view.getFloat64(position, true)

    const north =
      view.getFloat64(position + 8, true)

    if (
      !Number.isFinite(east) ||
      !Number.isFinite(north)
    ) {
      throw new Error('Coordenada no valida.')
    }

    return [east, north]
  }

  while (offset < bytes.byteLength) {

    if (offset + 12 > bytes.byteLength) {
      throw new Error('Registro incompleto.')
    }

    const recordNumber =
      view.getInt32(offset, false)

    const contentLength =
      view.getInt32(offset + 4, false) * 2

    const start = offset + 8

    const end = start + contentLength

    if (
      contentLength < 4 ||
      end > bytes.byteLength
    ) {
      throw new Error(
        'Longitud de registro invalida.'
      )
    }

    if (
      recordNumber !== features.length + 1
    ) {
      throw new Error(
        'Numeracion de registros inconsistente.'
      )
    }

    const type =
      view.getInt32(start, true)

    if (type !== 0 && type !== shapeType) {
      throw new Error(
        'Tipo geometrico inconsistente.'
      )
    }

    if (type === 0) {

      if (contentLength !== 4) {
        throw new Error('Registro nulo invalido.')
      }

      features.push({
        recordNumber,
        type: 'NULL',
        parts: [],
      })

    } else if (type === 1) {

      if (contentLength !== 20) {
        throw new Error(
          'Registro POINT invalido.'
        )
      }

      features.push({
        recordNumber,
        type: 'POINT',
        parts: [[coordinate(start + 4)]],
      })

    } else if (type === 5) {

      if (contentLength < 48) {
        throw new Error(
          'Registro poligonal incompleto.'
        )
      }

      const numParts =
        view.getInt32(start + 36, true)

      const numPoints =
        view.getInt32(start + 40, true)

      if (
        numParts < 1 ||
        numPoints < 4 ||
        numParts > numPoints ||
        contentLength !==
          44 + numParts * 4 + numPoints * 16
      ) {
        throw new Error(
          'Estructura poligonal invalida.'
        )
      }

      const partOffsets: number[] = []

      for (let i = 0; i < numParts; i++) {

        const index =
          view.getInt32(
            start + 44 + i * 4,
            true
          )

        if (
          index < 0 ||
          index >= numPoints ||
          (i === 0 && index !== 0) ||
          (i > 0 && index <= partOffsets[i - 1])
        ) {
          throw new Error(
            'Indice de parte invalido.'
          )
        }

        partOffsets.push(index)
      }

      partOffsets.push(numPoints)

      const pointsStart =
        start + 44 + numParts * 4

      const parts: Coordinate[][] = []

      for (let i = 0; i < numParts; i++) {

        const ring: Coordinate[] = []

        for (
          let j = partOffsets[i];
          j < partOffsets[i + 1];
          j++
        ) {
          ring.push(
            coordinate(pointsStart + j * 16)
          )
        }

        if (ring.length < 4) {
          throw new Error(
            'Anillo poligonal insuficiente.'
          )
        }

        const first = ring[0]

        const last = ring[ring.length - 1]

        if (
          first[0] !== last[0] ||
          first[1] !== last[1]
        ) {
          throw new Error(
            'Anillo poligonal no cerrado.'
          )
        }

        parts.push(ring)
      }

      features.push({
        recordNumber,
        type: 'POLYGON',
        parts,
      })
    }

    offset = end
  }

  return {
    shapeType,
    features,
  }
}