import type {
  MiningProject,
} from '../project-engine'

export type DetectedCRS = {
  crs: MiningProject['crs']
  epsg: number
}

export function detectCRS(
  wkt: string
): DetectedCRS | null {

  const text = wkt
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

  if (
    !text.startsWith('PROJCS') &&
    !text.startsWith('PROJCRS')
  ) {
    return null
  }

  const meridian = wkt.match(
    /PARAMETER\s*\[\s*"(?:Central_Meridian|Longitude of natural origin)"\s*,\s*(-?\d+(?:\.\d+)?)/i
  )

  const falseNorthing = wkt.match(
    /PARAMETER\s*\[\s*"(?:False_Northing|False northing)"\s*,\s*(\d+(?:\.\d+)?)/i
  )

  const falseEasting = wkt.match(
    /PARAMETER\s*\[\s*"(?:False_Easting|False easting)"\s*,\s*(\d+(?:\.\d+)?)/i
  )

  const scale = wkt.match(
    /PARAMETER\s*\[\s*"(?:Scale_Factor|Scale factor at natural origin)"\s*,\s*(\d+(?:\.\d+)?)/i
  )

  const latitudeOrigin = wkt.match(
    /PARAMETER\s*\[\s*"(?:Latitude_Of_Origin|Latitude of natural origin)"\s*,\s*(-?\d+(?:\.\d+)?)/i
  )

  if (
    !text.includes('TRANSVERSEMERCATOR') ||
    !meridian ||
    !falseNorthing ||
    !falseEasting ||
    !scale ||
    !latitudeOrigin ||
    Number(falseNorthing[1]) !== 10000000 ||
    Number(falseEasting[1]) !== 500000 ||
    Number(scale[1]) !== 0.9996 ||
    Number(latitudeOrigin[1]) !== 0
  ) {
    return null
  }

  const zone =
    Number(meridian[1]) === -75
      ? '18S'
      : Number(meridian[1]) === -69
        ? '19S'
        : null

  if (!zone) return null

  const candidates:
    MiningProject['crs']['datum'][] = []

  if (
    text.includes('PSAD56') ||
    text.includes('PROVISIONALSOUTHAMERICAN1956') ||
    text.includes('PROVISIONALSAMERICAN1956')
  ) {
    candidates.push('PSAD56')
  }

  if (
    text.includes('SAD69') ||
    text.includes('SOUTHAMERICAN1969')
  ) {
    candidates.push('SAD69')
  }

  if (
    text.includes('WGS84') ||
    text.includes('WGS1984') ||
    text.includes('WORLDGEODETICSYSTEM1984')
  ) {
    candidates.push('WGS84')
  }

  if (candidates.length !== 1) {
    return null
  }

  const datum = candidates[0]

  const codes = {
    PSAD56: {
      '18S': 24878,
      '19S': 24879,
    },
    SAD69: {
      '18S': 29188,
      '19S': 29189,
    },
    WGS84: {
      '18S': 32718,
      '19S': 32719,
    },
  }

  return {
    crs: { datum, zone },
    epsg: codes[datum][zone],
  }
}