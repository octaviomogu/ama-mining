'use client'

import { motion } from 'framer-motion'
import { ShieldCheck, TrendingUp, Users, Award } from 'lucide-react'

interface AboutProps {
  t: any
}

export default function About({ t }: AboutProps) {
  // Verificamos que t.about exista, si no usamos fallback
  const aboutData = t?.about || {
    label: 'Sobre AMA',
    title1: 'Inteligencia Minera',
    title2: 'con Estrategia',
    text1: 'AMA es una firma de advisory minero estratégico que protege, evalúa y desarrolla activos mineros con criterio legal, técnico y comercial. Operamos en Chile, Argentina y Perú con un enfoque integral y confidencial.',
    text2: 'Trabajamos bajo estricta confidencialidad para que cada decisión sobre su activo minero sea estratégica, informada y de alto valor.',
    mission: 'Proteger y maximizar el valor de activos mineros estratégicos mediante asesoría integral que integra criterio legal, técnico y comercial para la toma de decisiones de alto impacto.',
    vision: 'Ser la firma de advisory minero de referencia en Sudamérica, reconocida por nuestra capacidad de generar valor, proteger activos y conectar oportunidades en el triángulo minero de Chile, Argentina y Perú.',
    features: [
      { title: 'Protección Legal', desc: 'Constitución, revisión y defensa estratégica de concesiones mineras con enfoque preventivo.' },
      { title: 'Maximización de Valor', desc: 'Valorización, negociación y brokerage de activos mineros con visión comercial estratégica.' },
      { title: 'Networking Regional', desc: 'Conexiones clave con inversionistas, empresas y actores estratégicos en Chile, Argentina y Perú.' },
      { title: 'Experiencia Técnica', desc: 'Equipo con peritaje SERNAGEOMIN, ingeniería en minas y análisis territorial especializado.' },
    ],
  }

  const features = aboutData.features || []
  const icons = [
    <ShieldCheck key="1" className="text-[#D4A017]" size={28} />,
    <TrendingUp key="2" className="text-[#D4A017]" size={28} />,
    <Users key="3" className="text-[#D4A017]" size={28} />,
    <Award key="4" className="text-[#D4A017]" size={28} />,
  ]

  return (
    <section id="about" className="py-32 bg-[#050505]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Encabezado */}
        <div className="text-center mb-20">
          <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
            {aboutData.label}
          </div>

          <h2 className="text-5xl md:text-6xl font-black leading-tight mb-6">
            {aboutData.title1}
            <span className="block text-[#D4A017]">{aboutData.title2}</span>
          </h2>

          <p className="text-zinc-300 text-lg leading-relaxed max-w-4xl mx-auto">
            {aboutData.text1}
          </p>
        </div>

        {/* Grid de características */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {features.map((feature: any, index: number) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-[#0F0F0F] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-3xl p-8 text-center hover:shadow-[0_0_40px_rgba(212,160,23,0.1)]"
            >
              <div className="flex justify-center mb-4">{icons[index] || icons[0]}</div>
              <h3 className="text-xl font-bold mb-3 text-white">{feature.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Sección de misión y valores */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <img
              src="/images/mining-about.png"
              alt="Mining operation"
              className="rounded-[40px] shadow-[0_0_80px_rgba(0,0,0,0.7)] border border-zinc-800 w-full h-[500px] object-cover"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1513828583688-c52646db42da?q=80&w=800&auto=format&fit=crop'
              }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-6"
          >
            <div>
              <h3 className="text-3xl font-bold mb-3 text-white">Nuestra Misión</h3>
              <p className="text-zinc-400 leading-relaxed">{aboutData.mission}</p>
            </div>

            <div>
              <h3 className="text-3xl font-bold mb-3 text-white">Nuestra Visión</h3>
              <p className="text-zinc-400 leading-relaxed">{aboutData.vision}</p>
            </div>

            <div className="pt-4 border-t border-zinc-800">
              <p className="text-zinc-500 text-sm italic">{aboutData.text2}</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}