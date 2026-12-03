import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'MORI CAD',
  description: 'Editor CAD 2D experimental de AMA MINING para planos tecnicos.',
}

export default function MoriCadPage() {
  return (
    <main
      style={{
        width: '100%',
        height: 'calc(100dvh - 72px)',
        background: '#0b111a',
        overflow: 'hidden',
      }}
    >
      <iframe
        src="/mori-cad.html"
        title="MORI CAD - AMA MINING"
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          border: 0,
        }}
        allow="fullscreen"
      />
    </main>
  )
}