'use client'

import { motion } from 'framer-motion'

interface TeamProps {
  t: any
}

export default function Team({ t }: TeamProps) {
  return (
    <section id="team" className="py-32 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="text-center mb-20">
          <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
            {t.team.label}
          </div>

          <h2 className="text-5xl md:text-6xl font-black">{t.team.title}</h2>
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          <motion.div
            whileHover={{ y: -8 }}
            className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] overflow-hidden"
          >
            <img src="/images/octavio.png" alt="Octavio Moya" className="w-full h-[500px] object-cover" />
            <div className="p-8">
              <h3 className="text-3xl font-black mb-2">Octavio Moya</h3>
              <div className="text-[#D4A017] font-semibold mb-6">{t.team.octavio.role}</div>
              <p className="text-zinc-400 leading-relaxed">{t.team.octavio.text}</p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -8 }}
            className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] overflow-hidden"
          >
            <img src="/images/mariapaz.png" alt="María Paz Rivas" className="w-full h-[500px] object-cover" />
            <div className="p-8">
              <h3 className="text-3xl font-black mb-2">María Paz Rivas</h3>
              <div className="text-[#D4A017] font-semibold mb-6">{t.team.maria.role}</div>
              <p className="text-zinc-400 leading-relaxed">{t.team.maria.text}</p>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -8 }}
            className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] overflow-hidden flex flex-col justify-center items-center p-8 text-center"
          >
            <div className="w-24 h-24 rounded-full bg-[#D4A017]/20 flex items-center justify-center mb-6">
              <span className="text-4xl">⚙️</span>
            </div>
            <h3 className="text-3xl font-black mb-2">{t.team.technical.role}</h3>
            <p className="text-zinc-400 leading-relaxed">{t.team.technical.text}</p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}