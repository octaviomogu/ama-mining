'use client'

import { motion } from 'framer-motion'

interface TrustBarProps {
  lang: 'es' | 'en'
}

export default function TrustBar({ lang }: TrustBarProps) {
  const stats = {
    es: [
      { number: '+200', label: 'Concesiones tramitadas al año' },
      { number: '3', label: 'Países estratégicos' },
      { number: '100%', label: 'Confidencialidad garantizada' },
    ],
    en: [
      { number: '+200', label: 'Concessions processed per year' },
      { number: '3', label: 'Strategic countries' },
      { number: '100%', label: 'Confidentiality guaranteed' },
    ],
  }

  const currentStats = stats[lang]

  return (
    <section className="py-12 bg-[#0A0A0A] border-y border-zinc-800">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {currentStats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative"
            >
              <div className="text-4xl md:text-5xl font-black text-[#D4A017]">
                {stat.number}
              </div>
              <div className="text-zinc-400 text-sm mt-2">
                {stat.label}
              </div>
              {index < currentStats.length - 1 && (
                <div className="hidden md:block absolute right-0 top-1/2 transform -translate-y-1/2 w-px h-12 bg-zinc-800" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}