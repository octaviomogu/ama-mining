'use client'

import { motion } from 'framer-motion'
import { Pickaxe, ShieldCheck, Building2, MapPin } from 'lucide-react'

interface ServicesProps {
  t: any
}

export default function Services({ t }: ServicesProps) {
  const icons = [
    <Pickaxe key="1" size={40} />,
    <ShieldCheck key="2" size={40} />,
    <Building2 key="3" size={40} />,
    <MapPin key="4" size={40} />,
  ]

  return (
    <section id="services" className="py-32 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="text-center mb-20">
          <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
            {t.services.label}
          </div>

          <h2 className="text-5xl md:text-6xl font-black mb-6">{t.services.title}</h2>
          <p className="text-zinc-400 text-xl max-w-3xl mx-auto">{t.services.text}</p>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">
          {t.services.items.map((service: any, idx: number) => (
            <motion.div
              key={service.title}
              whileHover={{ y: -12 }}
              className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] p-8 hover:shadow-[0_0_50px_rgba(212,160,23,0.15)]"
            >
              <div className="text-[#D4A017] mb-6">{icons[idx]}</div>
              <h3 className="text-2xl font-bold mb-4">{service.title}</h3>
              <p className="text-zinc-400 leading-relaxed">{service.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}