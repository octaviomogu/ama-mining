import type {
  MiningProject,
} from '../project-engine'

type CRS = MiningProject['crs']

const DATUMS = {
  PSAD56: {
    name: 'PSAD56',
    datum: 'D_Provisional_S_American_1956',
    spheroid: 'International_1924',
    semiMajor: 6378388,
    inverseFlattening: 297,
    epsg: {
      '18S': 24878,
      '19S': 24879,
    },
  },

  WGS84: {
    name: 'WGS_1984',
    datum: 'D_WGS_1984',
    spheroid: 'WGS_1984',
    semiMajor: 6378137,
    inverseFlattening: 298.257223563,
    epsg: {
      '18S': 32718,
      '19S': 32719,
    },
  },

  SAD69: {
    name: 'SAD69',
    datum: 'D_South_American_1969',
    spheroid: 'GRS_1967_Truncated',
    semiMajor: 6378160,
    inverseFlattening: 298.25,
    epsg: {
      '18S': 29188,
      '19S': 29189,
    },
  },
} as const

export function getCRSDefinition(crs: CRS) {
  const datum = DATUMS[crs.datum]

  if (!datum) {
    throw new Error('Datum incompatible.')
  }

  if (crs.zone !== '18S' && crs.zone !== '19S') {
    throw new Error('Huso incompatible.')
  }

  const zone = crs.zone === '18S' ? 18 : 19

  const centralMeridian = zone * 6 - 183

  const epsg = datum.epsg[crs.zone]

  const wkt = [
    `PROJCS["${datum.name}_UTM_Zone_${zone}S",`,
    `GEOGCS["GCS_${datum.name}",`,
    `DATUM["${datum.datum}",`,
    `SPHEROID["${datum.spheroid}",`,
    `${datum.semiMajor},`,
    `${datum.inverseFlattening}]],`,
    'PRIMEM["Greenwich",0],',
    'UNIT["Degree",0.0174532925199433]],',
    'PROJECTION["Transverse_Mercator"],',
    'PARAMETER["False_Easting",500000],',
    'PARAMETER["False_Northing",10000000],',
    `PARAMETER["Central_Meridian",${centralMeridian}],`,
    'PARAMETER["Scale_Factor",0.9996],',
    'PARAMETER["Latitude_Of_Origin",0],',
    'UNIT["Meter",1]]',
  ].join('')

  return {
    epsg,
    zone,
    datum: crs.datum,
    hemisphere: 'S' as const,
    centralMeridian,
    wkt,
  }
}