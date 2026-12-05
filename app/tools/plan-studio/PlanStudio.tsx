'use client'

import { useMemo, useRef, useState } from 'react'
import { createRectangle } from '../lib/geo-engine/geometry'

const format = (value: number, decimals = 2) =>
  value.toLocaleString('es-CL', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

const field =
  'w-full rounded-lg border border-zinc-700 bg-[#090909] px-3 py-3 text-white outline-none focus:border-[#D4A017]'

const button =
  'rounded-lg border border-[#D4A017]/50 px-4 py-3 text-sm font-semibold text-[#D4A017] hover:bg-[#D4A017] hover:text-black transition-colors disabled:opacity-40'

function downloadFile(
  content: string,
  filename: string,
  type: string
) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename
  anchor.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function PlanStudio() {
  const [name, setName] = useState('PVARAS 1')
  const [owner, setOwner] = useState('')
  const [expert, setExpert] = useState('')
  const [region, setRegion] = useState('Los Lagos')
  const [commune, setCommune] = useState('Puerto Varas')
  const [caseNumber, setCaseNumber] = useState('')
  const [east, setEast] = useState('669115')
  const [north, setNorth] = useState('5424900')
  const [width, setWidth] = useState('1000')
  const [height, setHeight] = useState('1000')
  const [datum, setDatum] = useState('PSAD56')
  const [zone, setZone] = useState('18S')

  const svgRef = useRef<SVGSVGElement>(null)

  const plan = useMemo(() => {
    try {
      if ([east, north, width, height].some(v => !v.trim())) {
        return null
      }

      const e = Number(east)
      const n = Number(north)
      const w = Number(width)
      const h = Number(height)

      if (
        e - w / 2 < 100000 ||
        e + w / 2 > 900000 ||
        n - h / 2 < 0 ||
        n + h / 2 > 10000000
      ) return null

      return createRectangle({
        east: e,
        north: n,
        width: w,
        height: h,
      })
    } catch {
      return null
    }
  }, [east, north, width, height])

  const scale = plan
    ? Math.min(340 / Number(width), 320 / Number(height))
    : 1

  const projectX = (e: number) =>
    275 + (e - Number(east)) * scale

  const projectY = (n: number) =>
    260 - (n - Number(north)) * scale

  const filename = name.trim().replace(/[^a-zA-Z0-9_-]+/g, '_')
    || 'plano_minero'

  function exportCSV() {
    if (!plan) return

    const rows = [
      'PUNTO;NORTE;ESTE;DATUM;HUSO',
      ...[plan.center, ...plan.vertices].map(p =>
        [
          p.name,
          p.north.toFixed(2),
          p.east.toFixed(2),
          datum,
          zone,
        ].join(';')
      ),
    ]

    downloadFile(
      '\uFEFF' + rows.join('\r\n'),
      filename + '_coordenadas.csv',
      'text/csv;charset=utf-8'
    )
  }

  function exportSVG() {
    if (!svgRef.current || !plan) return

    const content = new XMLSerializer()
      .serializeToString(svgRef.current)

    downloadFile(
      content,
      filename + '_plano.svg',
      'image/svg+xml;charset=utf-8'
    )
  }

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-8">

        <div className="mb-8">
          <p className="text-xs tracking-[4px] uppercase text-[#D4A017] mb-3">
            Project Atlas / Engineering
          </p>

          <h1 className="text-4xl md:text-5xl font-black">
            Plan <span className="text-[#D4A017]">Studio.</span>
          </h1>

          <p className="text-zinc-400 mt-3">
            Generador paramétrico de planos mineros de exploración.
          </p>
        </div>

        <div className="grid xl:grid-cols-[340px_minmax(0,1fr)] gap-6">

          <aside className="rounded-2xl border border-zinc-800 bg-[#121212] p-5">

            <h2 className="font-bold text-[#D4A017] mb-5">
              Datos del proyecto
            </h2>

            <div className="space-y-4">

              {[
                ['Concesión', name, setName],
                ['Titular', owner, setOwner],
                ['Perito', expert, setExpert],
                ['Región', region, setRegion],
                ['Comuna', commune, setCommune],
                ['Expediente judicial', caseNumber, setCaseNumber],
              ].map(([label, value, setter]) => (
                <label key={String(label)} className="block">
                  <span className="text-xs text-zinc-400 block mb-2">
                    {String(label)}
                  </span>
                  <input
                    className={field}
                    value={String(value)}
                    onChange={e =>
                      (setter as (v: string) => void)(e.target.value)
                    }
                  />
                </label>
              ))}

              <div className="border-t border-zinc-800 pt-5">
                <h2 className="font-bold text-[#D4A017] mb-4">
                  Geometría UTM
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Este (m)', east, setEast],
                    ['Norte (m)', north, setNorth],
                    ['Ancho (m)', width, setWidth],
                    ['Largo (m)', height, setHeight],
                  ].map(([label, value, setter]) => (
                    <label key={String(label)}>
                      <span className="text-xs text-zinc-400 block mb-2">
                        {String(label)}
                      </span>
                      <input
                        type="number"
                        step="any"
                        className={field}
                        value={String(value)}
                        onChange={e =>
                          (setter as (v: string) => void)(e.target.value)
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="text-xs text-zinc-400 block mb-2">
                    Datum
                  </span>
                  <select
                    className={field}
                    value={datum}
                    onChange={e => setDatum(e.target.value)}
                  >
                    <option>PSAD56</option>
                    <option>WGS84</option>
                    <option>SAD69</option>
                  </select>
                </label>

                <label>
                  <span className="text-xs text-zinc-400 block mb-2">
                    Huso
                  </span>
                  <select
                    className={field}
                    value={zone}
                    onChange={e => setZone(e.target.value)}
                  >
                    <option>18S</option>
                    <option>19S</option>
                  </select>
                </label>
              </div>

              <p className="text-xs text-zinc-500">
                El datum y el huso identifican las coordenadas
                ingresadas. No realizan una transformación.
              </p>

            </div>
          </aside>

          <section className="min-w-0 space-y-5">

            <div className="flex flex-wrap gap-3 justify-between items-center">
              <div className="flex flex-wrap items-center gap-4">
  <h2 className="font-bold">Vista previa del plano</h2>

  <a
    href="/tools/plan-studio/polygon"
    className="rounded-lg border border-[#D4A017] px-4 py-2 text-sm text-[#D4A017] hover:bg-[#D4A017] hover:text-black"
  >
    Editor poligonal / Serrucho
  </a>
</div>

              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  disabled={!plan}
                  onClick={exportCSV}
                >
                  Exportar CSV
                </button>

                <button
                  className={button}
                  disabled={!plan}
                  onClick={exportSVG}
                >
                  Exportar SVG
                </button>
              </div>
            </div>

            {!plan ? (
              <div className="rounded-xl border border-red-900 bg-red-950/20 p-8">
                Revisa las coordenadas y dimensiones ingresadas.
              </div>
            ) : (
              <>
                <div className="bg-white rounded-xl p-2 md:p-4 overflow-hidden">

                  <svg
                    ref={svgRef}
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 900 600"
                    width="900"
                    height="600"
                    style={{ width: '100%', height: 'auto' }}
                    fontFamily="Arial, Helvetica, sans-serif"
                  >

                    <rect width="900" height="600" fill="white" />

                    <rect
                      x="10" y="10" width="880" height="580"
                      fill="none" stroke="black" strokeWidth="1.5"
                    />

                    <defs>
                      <pattern
                        id="grid"
                        width="40"
                        height="40"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M40 0H0V40"
                          fill="none"
                          stroke="#d5d5d5"
                          strokeWidth="0.6"
                        />
                      </pattern>
                    </defs>

                    <rect
                      x="20" y="20" width="510" height="480"
                      fill="url(#grid)" stroke="#777"
                    />

                    <polygon
                      points={plan.vertices.map(p =>
                        `${projectX(p.east)},${projectY(p.north)}`
                      ).join(' ')}
                      fill="#D4A017"
                      fillOpacity="0.07"
                      stroke="black"
                      strokeWidth="2"
                    />

                    <line
                      x1="275" y1="260"
                      x2={projectX(plan.vertices[0].east)}
                      y2={projectY(plan.vertices[0].north)}
                      stroke="black"
                      strokeDasharray="5 4"
                    />

                    <circle
                      cx="275" cy="260" r="4"
                      fill="white" stroke="black"
                    />

                    <text x="284" y="255" fontSize="12">
                      P.M.
                    </text>

                    {plan.vertices.map((p, i) => (
                      <g key={p.name}>
                        <circle
                          cx={projectX(p.east)}
                          cy={projectY(p.north)}
                          r="3.5"
                          fill="black"
                        />

                        <text
                          x={projectX(p.east) + (i === 0 || i === 3 ? -12 : 12)}
                          y={projectY(p.north) + (i < 2 ? -10 : 17)}
                          textAnchor={i === 0 || i === 3 ? 'end' : 'start'}
                          fontSize="13"
                          fontWeight="bold"
                        >
                          {p.name}
                        </text>
                      </g>
                    ))}

                    <path
                      d="M490 85V40L480 57M490 40L500 57"
                      fill="none"
                      stroke="black"
                      strokeWidth="2"
                    />

                    <text x="490" y="32" textAnchor="middle" fontSize="12">
                      N UTM
                    </text>

                    <text x="275" y="525" textAnchor="middle" fontSize="18" fontWeight="bold">
                      {name}
                    </text>

                    <text x="275" y="550" textAnchor="middle" fontSize="13">
                      SUPERFICIE UTM: {format(plan.hectares)} ha
                    </text>

                    <text x="275" y="572" textAnchor="middle" fontSize="10">
                      Vista esquemática / Sin escala oficial de impresión
                    </text>

                    <line x1="540" y1="10" x2="540" y2="590" stroke="black" />

                    <text x="715" y="35" textAnchor="middle" fontSize="14" fontWeight="bold">
                      COORDENADAS UTM
                    </text>

                    <text x="715" y="54" textAnchor="middle" fontSize="11">
                      {datum} / HUSO {zone}
                    </text>

                    {['PUNTO', 'NORTE', 'ESTE'].map((label, i) => (
                      <text
                        key={label}
                        x={[575, 690, 820][i]}
                        y="80"
                        fontSize="11"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {label}
                      </text>
                    ))}

                    {[plan.center, ...plan.vertices].map((p, i) => (
                      <g key={p.name}>
                        <line
                          x1="550" y1={88 + i * 24}
                          x2="880" y2={88 + i * 24}
                          stroke="#777" strokeWidth="0.6"
                        />

                        <text x="575" y={105 + i * 24} textAnchor="middle" fontSize="11">
                          {p.name}
                        </text>

                        <text x="690" y={105 + i * 24} textAnchor="middle" fontSize="11">
                          {format(p.north)}
                        </text>

                        <text x="820" y={105 + i * 24} textAnchor="middle" fontSize="11">
                          {format(p.east)}
                        </text>
                      </g>
                    ))}

                    <line x1="540" y1="215" x2="890" y2="215" stroke="black" />

                    <text x="715" y="237" textAnchor="middle" fontSize="12" fontWeight="bold">
                      LIGAZÓN P.M. - L1
                    </text>

                    <text x="555" y="260" fontSize="12">
                      Distancia UTM: {format(plan.connection.distance)} m
                    </text>

                    <text x="555" y="280" fontSize="12">
                      Azimut UTM: {format(plan.connection.azimuth, 4)} g
                    </text>

                    <line x1="540" y1="295" x2="890" y2="295" stroke="black" />

                    <text x="715" y="318" textAnchor="middle" fontSize="12">
                      CONCESIÓN DE EXPLORACIÓN
                    </text>

                    <text x="715" y="345" textAnchor="middle" fontSize="19" fontWeight="bold">
                      {name.slice(0, 28)}
                    </text>

                    {[
                      ['REGIÓN', region],
                      ['COMUNA', commune],
                      ['TITULAR', owner],
                      ['EXPEDIENTE', caseNumber],
                      ['PERITO', expert],
                      ['SUPERFICIE', format(plan.hectares) + ' ha'],
                      ['PERÍMETRO', format(plan.perimeter) + ' m'],
                    ].map(([label, value], i) => (
                      <g key={label}>
                        <text x="555" y={375 + i * 24} fontSize="11">
                          {label}: {value.slice(0, 38) || 'Pendiente'}
                        </text>
                      </g>
                    ))}

                    <line x1="540" y1="545" x2="890" y2="545" stroke="black" />

                    <text x="715" y="564" textAnchor="middle" fontSize="12" fontWeight="bold">
                      AMA PLAN STUDIO
                    </text>

                    <text x="715" y="580" textAnchor="middle" fontSize="9">
                      BORRADOR TÉCNICO / NO OFICIAL
                    </text>

                  </svg>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">

                  {[
                    ['Superficie', format(plan.hectares) + ' ha'],
                    ['Perímetro', format(plan.perimeter) + ' m'],
                    ['Ligazón', format(plan.connection.distance) + ' m'],
                    ['Azimut', format(plan.connection.azimuth, 4) + ' g'],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-zinc-800 bg-[#121212] p-4"
                    >
                      <p className="text-xs text-zinc-400">{label}</p>
                      <p className="text-xl font-bold text-[#D4A017] mt-2">
                        {value}
                      </p>
                    </div>
                  ))}

                </div>

                <div className="rounded-xl border border-zinc-800 bg-[#121212] p-5 overflow-x-auto">

                  <h2 className="font-bold mb-5">
                    Cuadro de coordenadas
                  </h2>

                  <table className="w-full text-sm text-left">
                    <thead className="text-zinc-400">
                      <tr>
                        <th className="pb-3">Punto</th>
                        <th className="pb-3 text-right">Norte UTM</th>
                        <th className="pb-3 text-right">Este UTM</th>
                      </tr>
                    </thead>

                    <tbody>
                      {[plan.center, ...plan.vertices].map(p => (
                        <tr key={p.name} className="border-t border-zinc-800">
                          <td className="py-3 font-semibold text-[#D4A017]">
                            {p.name}
                          </td>
                          <td className="py-3 text-right">
                            {format(p.north)}
                          </td>
                          <td className="py-3 text-right">
                            {format(p.east)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <h2 className="font-bold mt-8 mb-5">
                    Distancias y azimuts
                  </h2>

                  <table className="w-full text-sm text-left">
                    <thead className="text-zinc-400">
                      <tr>
                        <th className="pb-3">Tramo</th>
                        <th className="pb-3 text-right">Distancia</th>
                        <th className="pb-3 text-right">Azimut</th>
                      </tr>
                    </thead>

                    <tbody>
                      {plan.sides.map(side => (
                        <tr
                          key={side.from}
                          className="border-t border-zinc-800"
                        >
                          <td className="py-3">
                            {side.from} - {side.to}
                          </td>
                          <td className="py-3 text-right">
                            {format(side.distance)} m
                          </td>
                          <td className="py-3 text-right">
                            {format(side.azimuth, 4)} g
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              </>
            )}

            <p className="text-xs text-zinc-500 leading-relaxed">
              Versión experimental 0.1. Cálculos geométricos en
              coordenadas planas UTM. No aplica correcciones geodésicas,
              transformaciones de datum ni validación normativa.
              Requiere revisión profesional.
            </p>

          </section>
        </div>
      </div>
    </main>
  )
}