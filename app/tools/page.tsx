import Link from 'next/link';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Herramientas | AMA MINING', description: 'Conversión UTM, transformación de datum, mensura preliminar y MORI CAD.' };
const cards = [
  { n:'01', title:'Conversor UTM', label:'Coordenadas geográficas y UTM', detail:'WGS84 · Husos 18S y 19S · Exportación CSV', href:'/tools/geo-tools?tab=coords' },
  { n:'02', title:'Transformador de Datum', label:'Conversión geodésica referencial', detail:'WGS84 · PSAD56 · SAD69', href:'/tools/geo-tools?tab=datum' },
  { n:'03', title:'SHP a Mensura', label:'Análisis preliminar de geometrías', detail:'Vértices · Superficie · Perímetro', href:'/tools/geo-tools?tab=mensura' },
  { n:'04', title:'MORI CAD', label:'Editor técnico 2D', detail:'Dibujo · Capas · Exportación', href:'/tools/mori-cad' },
  { n:'05', title:'Patentes y Rebajas 2.0', label:'Simulador de patentes mineras', detail:'Diagnostico juridico | Carteras mineras | Simulacion financiera', href:'/tools/patentes' },
];
export default function ToolsPage(){return <main className="min-h-screen bg-[#050505] text-white px-6 py-12 md:py-20">
<div className="max-w-6xl mx-auto"><nav className="mb-14 flex flex-wrap justify-between items-center gap-4"><Link href="/" className="text-2xl font-black tracking-[4px]">AMA<span className="text-[#D4A017]">.</span></Link><Link href="/" className="text-zinc-300 hover:text-[#D4A017]">← Volver a inicio</Link></nav>
<div className="uppercase tracking-[5px] text-[#D4A017] text-sm font-bold mb-4">Andes Mining Advisory · Geo Tools</div><h1 className="text-4xl md:text-6xl font-black mb-5">Herramientas <span className="text-[#D4A017]">mineras</span></h1><p className="text-zinc-400 text-lg max-w-3xl mb-12">Suite digital para profesionales de minería, geología, topografía y gestión territorial.</p>
<div className="grid md:grid-cols-2 gap-6">{cards.map(card=><Link key={card.n} href={card.href} className="group block bg-[#121212] border border-zinc-800 hover:border-[#D4A017] transition-colors rounded-3xl p-8"><div className="text-[#D4A017] font-bold text-sm mb-6">{card.n} / AMA TOOLS</div><h2 className="text-2xl font-black mb-3 group-hover:text-[#D4A017]">{card.title}</h2><p className="text-zinc-200 mb-3">{card.label}</p><p className="text-zinc-500 text-sm mb-6">{card.detail}</p><span className="text-[#D4A017] font-semibold">Abrir herramienta →</span></Link>)}</div>
<p className="text-zinc-500 text-xs leading-relaxed mt-10">Las transformaciones geodésicas y los antecedentes de mensura son preliminares. Requieren revisión y validación técnica para usos oficiales.</p></div></main>}
