import type { ReactNode } from 'react';
import Link from 'next/link';
export default function AmaLayout({children}:{children:ReactNode}) {
 return <main className="min-h-screen bg-neutral-950 text-white"><header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 p-5"><Link href="/ama" className="font-bold tracking-widest text-amber-400">AMA TECHNOLOGY</Link><Link href="/tools">Herramientas</Link></header><div className="mx-auto max-w-5xl p-6">{children}</div></main>;
}