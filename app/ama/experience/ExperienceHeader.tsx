import Link from 'next/link'
import { ROUTES } from './navigation'
import { ThemeSwitch } from './ExperienceTheme'

const linkClass = 'rounded-md px-2 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400'

export default function ExperienceHeader() {
  return (
    <header className="ama-header sticky top-0 z-50 border-b">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-7">
        <Link href={ROUTES.landing} className="shrink-0 rounded focus-visible:outline-2 focus-visible:outline-amber-400" aria-label="AMA Mining Studio, inicio">
          <span className="block text-2xl font-black tracking-[.16em] leading-none">AMA<span className="ama-brand-dot">.</span></span>
          <span className="mt-1 block text-[10px] tracking-widest text-zinc-400">MINING TECHNOLOGY</span>
        </Link>
        <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-1 sm:gap-3">
          <Link className={linkClass} href={ROUTES.tools} prefetch={false}>Herramientas</Link>
          <Link className={linkClass} href={ROUTES.services} prefetch={false}>Servicios</Link>
          <Link className="rounded-lg bg-amber-400 px-4 py-3 text-sm font-bold text-black hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400" href={ROUTES.workspace} prefetch={false}>Mi espacio</Link>
        </nav>
        <ThemeSwitch />
      </div>
    </header>
  )
}
