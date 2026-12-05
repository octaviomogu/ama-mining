export type DBFValue =
  string | number | boolean | null

export type DBFRecord = {
  deleted: boolean
  attributes: Record<string, DBFValue>
}

export type DBFField = {
  name: string
  type: string
  length: number
  decimals: number
}

export type DBFDocument = {
  fields: DBFField[]
  records: DBFRecord[]
  encoding: string
}

function getDecoder(encoding: string) {

  const value = encoding
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

  if (
    value === 'utf8' ||
    value === '65001'
  ) {
    return new TextDecoder('utf-8', {
      fatal: true,
    })
  }

  if (
    value === '1252' ||
    value === 'cp1252' ||
    value === 'windows1252' ||
    value === 'iso88591' ||
    value === 'latin1'
  ) {
    return new TextDecoder('windows-1252')
  }

  if (!value) {
    return new TextDecoder('windows-1252')
  }

  throw new Error(
    `Codificacion DBF no soportada: ${encoding}`
  )
}

export function readDBF(
  bytes: Uint8Array,
  encoding = ''
): DBFDocument {

  if (bytes.byteLength < 33) {
    throw new Error('Cabecera DBF incompleta.')
  }

  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength
  )

  const decoder = getDecoder(encoding)

  const recordCount =
    view.getUint32(4, true)

  const headerLength =
    view.getUint16(8, true)

  const recordLength =
    view.getUint16(10, true)

  if (
    headerLength < 33 ||
    headerLength > bytes.byteLength ||
    recordLength < 1 ||
    recordCount > 100000 ||
    headerLength +
      recordCount * recordLength >
      bytes.byteLength
  ) {
    throw new Error(
      'Estructura DBF inconsistente.'
    )
  }

  const fields: DBFField[] = []

  let offset = 32

  let totalLength = 1

  while (
    offset < headerLength &&
    bytes[offset] !== 0x0D
  ) {

    if (offset + 32 > headerLength) {
      throw new Error(
        'Descriptor DBF incompleto.'
      )
    }

    const name = decoder
      .decode(bytes.subarray(offset, offset + 11))
      .replace(/\0.*$/, '')
      .trim()

    const type =
      String.fromCharCode(bytes[offset + 11])

    const length =
      bytes[offset + 16]

    const decimals =
      bytes[offset + 17]

    if (
      !name ||
      !length ||
      fields.some(
        field => field.name.toUpperCase()
          === name.toUpperCase()
      )
    ) {
      throw new Error(
        'Campo DBF invalido o duplicado.'
      )
    }

    if (!['C', 'N', 'F', 'L', 'D'].includes(type)) {
      throw new Error(
        `Tipo de campo DBF no soportado: ${type}`
      )
    }

    fields.push({
      name,
      type,
      length,
      decimals,
    })

    totalLength += length

    offset += 32
  }

  if (
    offset >= headerLength ||
    bytes[offset] !== 0x0D ||
    totalLength !== recordLength
  ) {
    throw new Error(
      'Longitud de campos DBF inconsistente.'
    )
  }

  const records: DBFRecord[] = []

  for (let i = 0; i < recordCount; i++) {

    const start =
      headerLength + i * recordLength

    const flag = bytes[start]

    if (flag !== 0x20 && flag !== 0x2A) {
      throw new Error(
        'Indicador de registro DBF invalido.'
      )
    }

    const attributes:
      Record<string, DBFValue> =
        Object.create(null)

    let cursor = start + 1

    for (const field of fields) {

      const raw = decoder
        .decode(
          bytes.subarray(
            cursor,
            cursor + field.length
          )
        )
        .trim()

      cursor += field.length

      let value: DBFValue = raw

      if (!raw) {

        value = null

      } else if (
        field.type === 'N' ||
        field.type === 'F'
      ) {

        if (/^\*+$/.test(raw)) {

          value = null

        } else {

          const number = Number(raw)

          if (!Number.isFinite(number)) {
            throw new Error(
              `Valor numerico DBF invalido: ${field.name}`
            )
          }

          value = number
        }

      } else if (field.type === 'L') {

        const logical = raw.toUpperCase()

        value =
          ['T', 'Y'].includes(logical)
            ? true
            : ['F', 'N'].includes(logical)
              ? false
              : null
      }

      attributes[field.name] = value
    }

    records.push({
      deleted: flag === 0x2A,
      attributes,
    })
  }

  return {
    fields,
    records,
    encoding: decoder.encoding,
  }
}