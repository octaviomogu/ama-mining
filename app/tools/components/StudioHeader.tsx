import Link from 'next/link'
import { ArrowLeft, LayoutGrid } from 'lucide-react'

export default function StudioHeader() {
  return (
    <header className="sticky top-0 z-50 bg-[#050505]/95 backdrop-blur-xl border-b border-zinc-800 text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-[72px] flex items-center justify-between gap-4">

        <Link href="/" className="shrink-0">
          <div className="text-2xl font-black tracking-[5px] leading-none">
            AMA<span className="text-[#D4A017]">.</span>
          </div>
          <div className="text-[8px] md:text-[10px] tracking-[2px] text-zinc-400 mt-2">
            MINING TECHNOLOGY
          </div>
        </Link>

        <nav className="flex items-center gap-3 md:gap-6">
          <Link
            href="/tools"
            className="flex items-center gap-2 text-sm text-zinc-300 hover:text-[#D4A017] transition-colors"
          >
            <LayoutGrid size={18} />
            <span className="hidden sm:inline">Herramientas</span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl border border-[#D4A017]/50 px-3 md:px-5 py-2.5 text-xs md:text-sm text-[#D4A017] hover:bg-[#D4A017] hover:text-black transition-all"
          >
            <ArrowLeft size={16} />
            <span>Volver a AMA</span>
          </Link>
        </nav>

      </div>
    </header>
  )
}