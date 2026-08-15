'use client'

import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

interface HeroProps {
  t: any
}

export default function Hero({ t }: HeroProps) {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center scale-110"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1513828583688-c52646db42da?q=80&w=2000&auto=format&fit=crop')",
        }}
      />
      <div className="absolute inset-0 bg-black/80" />
      <div className="absolute top-0 left-0 w-[700px] h-[700px] bg-[#D4A017]/20 blur-[160px] rounded-full" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-orange-500/10 blur-[160px] rounded-full" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-40">
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="max-w-5xl"
        >
          <div className="uppercase tracking-[8px] text-[#D4A017] text-sm font-semibold mb-6">
            {t.hero.label}
          </div>

          <h1 className="text-6xl md:text-8xl lg:text-[110px] font-black leading-none mb-8">
            {t.hero.title1}
            <span className="block text-[#D4A017] drop-shadow-[0_0_25px_rgba(212,160,23,0.5)]">
              {t.hero.title2}
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-zinc-300 leading-relaxed max-w-4xl mb-10">
            {t.hero.text}
          </p>

          <div className="flex flex-wrap gap-5">
            <a
              href="#contact"
              className="bg-[#D4A017] hover:bg-[#f1bc2d] transition-all text-black font-bold px-8 py-4 rounded-2xl flex items-center gap-3 shadow-[0_0_40px_rgba(212,160,23,0.4)]"
            >
              {t.hero.cta1}
            </a>

            <a
              href="#services"
              className="border border-zinc-700 hover:border-[#D4A017] transition-all px-8 py-4 rounded-2xl font-semibold backdrop-blur-md"
            >
              {t.hero.cta2}
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}