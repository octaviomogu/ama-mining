export type SHXValidation = {
  valid: true
  records: number
}

export function validateSHX(
  shp: Uint8Array,
  shx: Uint8Array
): SHXValidation {

  if (
    shp.byteLength < 100 ||
    shx.byteLength < 100 ||
    (shx.byteLength - 100) % 8 !== 0
  ) {
    throw new Error(
      'Estructura SHP/SHX invalida.'
    )
  }

  const geometry = new DataView(
    shp.buffer,
    shp.byteOffset,
    shp.byteLength
  )

  const index = new DataView(
    shx.buffer,
    shx.byteOffset,
    shx.byteLength
  )

  if (
    geometry.getInt32(0, false) !== 9994 ||
    index.getInt32(0, false) !== 9994 ||
    geometry.getInt32(28, true) !== 1000 ||
    index.getInt32(28, true) !== 1000 ||
    index.getInt32(24, false) * 2
      !== shx.byteLength ||
    geometry.getInt32(24, false) * 2
      !== shp.byteLength ||
    index.getInt32(32, true)
      !== geometry.getInt32(32, true)
  ) {
    throw new Error(
      'Cabeceras SHP/SHX inconsistentes.'
    )
  }

  const records =
    (shx.byteLength - 100) / 8

  let expectedOffset = 100

  for (let i = 0; i < records; i++) {

    const position = 100 + i * 8

    const offset =
      index.getInt32(position, false) * 2

    const length =
      index.getInt32(position + 4, false) * 2

    if (
      offset !== expectedOffset ||
      length < 4 ||
      offset + 8 + length > shp.byteLength
    ) {
      throw new Error(
        `Indice SHX invalido: registro ${i + 1}`
      )
    }

    const shpLength =
      geometry.getInt32(offset + 4, false) * 2

    if (shpLength !== length) {
      throw new Error(
        `Longitud SHP/SHX inconsistente: ${i + 1}`
      )
    }

    if (
      geometry.getInt32(offset, false) !== i + 1
    ) {
      throw new Error(
        'Numeracion de registros inconsistente.'
      )
    }

    expectedOffset = offset + 8 + length
  }

  if (expectedOffset !== shp.byteLength) {
    throw new Error(
      'Existen registros SHP sin indexar.'
    )
  }

  return {
    valid: true,
    records,
  }
}