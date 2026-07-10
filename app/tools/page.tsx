import Link from 'next/link'

export default function ToolsPage() {
  return (
    <main className="min-h-screen bg-[#0B1118] text-white px-6 py-24">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="text-[#CFAE52] hover:underline">
          ← Volver a AMA
        </Link>

        <section className="mt-12">
          <div className="uppercase tracking-[6px] text-[#CFAE52] text-sm font-semibold mb-5">
            AMA Tools
          </div>

          <h1 className="text-5xl md:text-7xl font-black leading-tight mb-8">
            Plataforma en desarrollo
          </h1>

          <p className="text-[#A6B0BB] text-xl leading-relaxed">
            AMA Tools se encuentra en desarrollo privado. Próximamente estará
            disponible como plataforma geoespacial para expedientes técnicos.
          </p>
        </section>
      </div>
    </main>
  )
}