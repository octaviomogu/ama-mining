'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Pickaxe,
  Building2,
  Globe2,
  Phone,
  Mail,
  MessageCircle,
  Download,
  CheckCircle,
} from 'lucide-react'

import TrustBar from './components/TrustBar'

const content = {
  es: {
    nav: ['Nosotros', 'Servicios', 'Regiones', 'Equipo', 'Herramientas', 'Contacto'],
    heroLabel: 'Andes Mining Advisory',
    heroTitle1: 'Protegemos y',
    heroTitle2: 'maximizamos su activo',
    heroText:
      'Asesoría integral para titulares de concesiones, inversionistas y empresas mineras. Decidimos con criterio legal, técnico y comercial en Chile, Argentina y Perú.',
    cta1: 'Proteger mi activo →',
    cta2: 'Ver servicios',
    aboutLabel: 'Sobre AMA',
    aboutTitle1: 'Inteligencia Minera',
    aboutTitle2: 'con Estrategia',
    aboutText1:
      'AMA integra la visión legal que protege, la técnica que evalúa y la comercial que negocia. Nuestra experiencia abarca concesiones mineras, due diligence, brokerage y estrategia regional en el triángulo minero de Sudamérica.',
    aboutText2:
      'Trabajamos bajo estricta confidencialidad para que cada decisión sobre su activo minero sea estratégica, informada y de alto valor.',
    servicesLabel: 'Servicios Estratégicos',
    servicesTitle: 'Áreas de Advisory',
    servicesText:
      'Soluciones premium para compañías mineras, inversionistas y propietarios de activos estratégicos.',
    regionsLabel: 'Regiones Estratégicas',
    regionsTitle1: 'Chile, Argentina',
    regionsTitle2: 'y Perú',
    teamLabel: 'Liderazgo',
    teamTitle: 'Equipo Fundador',
    contactLabel: 'Contacto',
    contactTitle1: 'Construyendo',
    contactTitle2: 'Oportunidades Mineras',
    contactText:
      'AMA opera bajo estrictos estándares de confidencialidad y una visión minera estratégica de largo plazo.',
    octavioRole: 'Founder & Strategic Mining Advisor',
    octavioText:
      'Especialista en concesiones mineras, protección territorial estratégica, inteligencia minera y advisory binacional.',
    mariaRole: 'Chief Communications Officer',
    mariaText:
      'Especialista en comunicaciones corporativas, posicionamiento institucional y relaciones estratégicas.',
    formName: 'Nombre',
    formCompany: 'Empresa',
    formEmail: 'Email',
    formPhone: 'Teléfono',
    formType: 'Tipo de consulta',
    formMessage: 'Mensaje',
    formButton: 'Enviar Consulta Estratégica',
    focusTitle: 'Foco Estratégico',
    downloadTitle: '📥 Recursos Gratuitos',
    downloadText: 'Descargue nuestro checklist "5 errores críticos al mantener concesiones mineras en Chile"',
    downloadButton: 'Descargar',
    downloadPlaceholder: 'Su email para recibirlo',
  },

  en: {
    nav: ['About', 'Services', 'Regions', 'Team', 'Tools', 'Contact'],
    heroLabel: 'Andes Mining Advisory',
    heroTitle1: 'Protect and',
    heroTitle2: 'maximize your asset',
    heroText:
      'Comprehensive advisory for concession holders, investors and mining companies. We decide with legal, technical and commercial criteria in Chile, Argentina and Peru.',
    cta1: 'Protect my asset →',
    cta2: 'View services',
    aboutLabel: 'About AMA',
    aboutTitle1: 'Mining Intelligence',
    aboutTitle2: 'with Strategy',
    aboutText1:
      'AMA integrates the legal vision that protects, the technical that evaluates and the commercial that negotiates. Our expertise covers mining concessions, due diligence, brokerage and regional strategy in South America\'s mining triangle.',
    aboutText2:
      'We work under strict confidentiality so that every decision about your mining asset is strategic, informed and high-value.',
    servicesLabel: 'Strategic Services',
    servicesTitle: 'Advisory Areas',
    servicesText:
      'Premium solutions for mining companies, investors and strategic asset owners.',
    regionsLabel: 'Strategic Regions',
    regionsTitle1: 'Chile, Argentina',
    regionsTitle2: 'and Peru',
    teamLabel: 'Leadership',
    teamTitle: 'Founding Team',
    contactLabel: 'Contact',
    contactTitle1: 'Building Strategic',
    contactTitle2: 'Mining Opportunities',
    contactText:
      'AMA operates with strict confidentiality standards and a strategic long-term mining vision.',
    octavioRole: 'Founder & Strategic Mining Advisor',
    octavioText:
      'Specialist in mining concessions, strategic territorial protection, mining intelligence and cross-border advisory.',
    mariaRole: 'Chief Communications Officer',
    mariaText:
      'Specialist in corporate communications, institutional positioning and strategic relationships.',
    formName: 'Name',
    formCompany: 'Company',
    formEmail: 'Email',
    formPhone: 'Phone',
    formType: 'Inquiry Type',
    formMessage: 'Message',
    formButton: 'Send Strategic Inquiry',
    focusTitle: 'Strategic Focus',
    downloadTitle: '📥 Free Resources',
    downloadText: 'Download our checklist "5 critical mistakes when maintaining mining concessions in Chile"',
    downloadButton: 'Download',
    downloadPlaceholder: 'Your email to receive it',
  },
}

const services = {
  es: [
    ['Concesiones Mineras', 'Protección estratégica y asesoría concesional. Evitamos la pérdida de sus derechos mineros.'],
    ['Due Diligence Integral', 'Evaluación legal, técnica y territorial. Tome decisiones de inversión sin riesgos ocultos.'],
    ['Brokerage Minero', 'Intermediación confidencial de activos. Maximizamos el valor en cada negociación.'],
    ['Advisory Regional', 'Estrategia de entrada y desarrollo en Chile, Argentina y Perú con visión local.'],
  ],
  en: [
    ['Mining Concessions', 'Strategic protection and advisory. Prevent the loss of your mining rights.'],
    ['Integral Due Diligence', 'Legal, technical and territorial evaluation. Make investment decisions with no hidden risks.'],
    ['Mining Brokerage', 'Confidential asset intermediation. Maximize value in every negotiation.'],
    ['Regional Advisory', 'Entry and development strategy in Chile, Argentina and Peru with local insight.'],
  ],
}

const regions = {
  es: [
    'San Juan – Expansión del Cobre',
    'Salta, Catamarca y Jujuy – Triángulo del Litio',
    'Antofagasta – Capital Minera de Chile',
    'Santiago – Centro Financiero y Corporativo',
    'Perú – Cobre, Oro y Plata',
  ],
  en: [
    'San Juan – Copper Expansion',
    'Salta, Catamarca & Jujuy – Lithium Triangle',
    'Antofagasta – Chile\'s Mining Capital',
    'Santiago – Financial & Corporate Hub',
    'Peru – Copper, Gold & Silver',
  ],
}

export default function Home() {
  const [lang, setLang] = useState<'es' | 'en'>('es')
  const t = content[lang]

  return (
    <main className="bg-[#050505] text-white overflow-hidden">
      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/56968631097"
        target="_blank"
        className="fixed bottom-6 right-6 z-50 bg-[#D4A017] hover:scale-110 transition-all text-black p-5 rounded-full shadow-[0_0_40px_rgba(212,160,23,0.6)]"
      >
        <MessageCircle size={28} />
      </a>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-black/30 backdrop-blur-2xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between">
          <div className="text-2xl font-black tracking-[5px]">
            AMA<span className="text-[#D4A017]">.</span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-300">
            <a href="#about" className="hover:text-[#D4A017] transition-all">{t.nav[0]}</a>
            <a href="#services" className="hover:text-[#D4A017] transition-all">{t.nav[1]}</a>
            <a href="#regions" className="hover:text-[#D4A017] transition-all">{t.nav[2]}</a>
            <a href="#team" className="hover:text-[#D4A017] transition-all">{t.nav[3]}</a>
            <a href="/tools" className="hover:text-[#D4A017] transition-all font-semibold">{t.nav[4]}</a>
            <a href="#contact" className="hover:text-[#D4A017] transition-all">{t.nav[5]}</a>
          </nav>

          <a href="/tools" className="md:hidden text-[#D4A017] font-semibold text-xs">
            {lang === 'es' ? 'Herramientas' : 'Tools'}
          </a>
          <button
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            className="border border-zinc-700 hover:border-[#D4A017] rounded-full px-4 py-2 text-sm flex items-center gap-2 transition-all"
          >
            <Globe2 size={16} />
            {lang === 'es' ? 'EN' : 'ES'}
          </button>
        </div>
      </header>

      {/* Hero Section */}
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
              {t.heroLabel}
            </div>

            <h1 className="text-6xl md:text-8xl lg:text-[110px] font-black leading-none mb-8">
              {t.heroTitle1}
              <span className="block text-[#D4A017] drop-shadow-[0_0_25px_rgba(212,160,23,0.5)]">
                {t.heroTitle2}
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-zinc-300 leading-relaxed max-w-4xl mb-10">
              {t.heroText}
            </p>

            <div className="flex flex-wrap gap-5">
              <a
                href="#contact"
                className="bg-[#D4A017] hover:bg-[#f1bc2d] transition-all text-black font-bold px-8 py-4 rounded-2xl flex items-center gap-3 shadow-[0_0_40px_rgba(212,160,23,0.4)]"
              >
                {t.cta1}
              </a>

              <a
                href="#services"
                className="border border-zinc-700 hover:border-[#D4A017] transition-all px-8 py-4 rounded-2xl font-semibold backdrop-blur-md"
              >
                {t.cta2}
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Bar */}
      <TrustBar lang={lang} />

      {/* About Section */}
      <section id="about" className="py-32 bg-[#050505]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-2 gap-20 items-center">
          <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
              {t.aboutLabel}
            </div>

            <h2 className="text-5xl md:text-6xl font-black leading-tight mb-8">
              {t.aboutTitle1}
              <span className="block text-[#D4A017]">{t.aboutTitle2}</span>
            </h2>

            <p className="text-zinc-300 text-lg leading-relaxed mb-6">{t.aboutText1}</p>
            <p className="text-zinc-500 text-lg leading-relaxed">{t.aboutText2}</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            <img
              src="/images/mining-about.png"
              alt="Mining operation"
              className="rounded-[40px] shadow-[0_0_80px_rgba(0,0,0,0.7)] border border-zinc-800 w-full h-[620px] object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-32 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="text-center mb-20">
            <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
              {t.servicesLabel}
            </div>

            <h2 className="text-5xl md:text-6xl font-black mb-6">{t.servicesTitle}</h2>
            <p className="text-zinc-400 text-xl max-w-3xl mx-auto">{t.servicesText}</p>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">
            {services[lang].map(([title, desc], idx) => {
              const icons = [
                <Pickaxe key="1" size={40} />,
                <ShieldCheck key="2" size={40} />,
                <Building2 key="3" size={40} />,
                <MapPin key="4" size={40} />,
              ]

              return (
                <motion.div
                  key={title}
                  whileHover={{ y: -12 }}
                  className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] p-8 hover:shadow-[0_0_50px_rgba(212,160,23,0.15)]"
                >
                  <div className="text-[#D4A017] mb-6">{icons[idx]}</div>
                  <h3 className="text-2xl font-bold mb-4">{title}</h3>
                  <p className="text-zinc-400 leading-relaxed">{desc}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      

      {/* Regions Section */}
      <section id="regions" className="py-32 bg-[#050505]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-2 gap-20 items-center">
          <div>
            <img
              src="/images/mining-about.png"
              alt="Strategic mining regions"
              className="rounded-[40px] border border-zinc-800 shadow-[0_0_80px_rgba(0,0,0,0.7)] w-full h-[620px] object-cover"
            />
          </div>

          <div>
            <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
              {t.regionsLabel}
            </div>

            <h2 className="text-5xl md:text-6xl font-black leading-tight mb-10">
              {t.regionsTitle1}
              <span className="block text-[#D4A017]">{t.regionsTitle2}</span>
            </h2>

            <div className="space-y-5">
              {regions[lang].map((region) => (
                <div
                  key={region}
                  className="bg-[#151515] border border-zinc-800 rounded-2xl p-5 flex items-center gap-4 hover:border-[#D4A017] transition-all"
                >
                  <div className="w-4 h-4 rounded-full bg-[#D4A017]" />
                  <span className="text-zinc-200 text-lg">{region}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section id="team" className="py-32 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="text-center mb-20">
            <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
              {t.teamLabel}
            </div>

            <h2 className="text-5xl md:text-6xl font-black">{t.teamTitle}</h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-10">
            <motion.div
              whileHover={{ y: -8 }}
              className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] overflow-hidden"
            >
              <img src="/images/octavio.png" alt="Octavio Moya" className="w-full h-[600px] object-cover" />

              <div className="p-8">
                <h3 className="text-3xl font-black mb-2">Octavio Moya</h3>
                <div className="text-[#D4A017] font-semibold mb-6">{t.octavioRole}</div>
                <p className="text-zinc-400 leading-relaxed">{t.octavioText}</p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -8 }}
              className="bg-[#151515] border border-zinc-800 hover:border-[#D4A017] transition-all rounded-[32px] overflow-hidden"
            >
              <img src="/images/mariapaz.png" alt="María Paz Rivas" className="w-full h-[600px] object-cover" />

              <div className="p-8">
                <h3 className="text-3xl font-black mb-2">María Paz Rivas</h3>
                <div className="text-[#D4A017] font-semibold mb-6">{t.mariaRole}</div>
                <p className="text-zinc-400 leading-relaxed">{t.mariaText}</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-32 bg-[#050505] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#D4A017]/10 to-transparent" />

        <div className="relative max-w-6xl mx-auto px-6 lg:px-10">
          <div className="text-center mb-16">
            <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
              {t.contactLabel}
            </div>

            <h2 className="text-5xl md:text-7xl font-black leading-tight mb-8">
              {t.contactTitle1}
              <span className="block text-[#D4A017]">{t.contactTitle2}</span>
            </h2>

            <p className="text-zinc-300 text-xl leading-relaxed max-w-3xl mx-auto">
              {t.contactText}
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-14 items-start">
            <div className="space-y-8">
              {/* Contact Info */}
              <div className="bg-[#111111] border border-zinc-800 rounded-[30px] p-8">
                <div className="flex items-center gap-4 mb-5">
                  <Mail className="text-[#D4A017]" size={28} />
                  <div>
                    <div className="text-zinc-400 text-sm">Email</div>
                    <div className="text-xl font-semibold">octaviomoya@gmail.com</div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <Phone className="text-[#D4A017]" size={28} />
                  <div>
                    <div className="text-zinc-400 text-sm">{t.formPhone}</div>
                    <div className="text-xl font-semibold">+56 9 6863 1097</div>
                  </div>
                </div>
              </div>

              {/* Free Resource Download */}
              <div className="bg-[#111111] border border-zinc-800 rounded-[30px] p-8">
                <h3 className="text-2xl font-bold mb-4 text-[#D4A017]">
                  {t.downloadTitle}
                </h3>
                <p className="text-zinc-300 mb-6">
                  {t.downloadText}
                </p>
                <div className="flex gap-3">
                  <input
                    type="email"
                    placeholder={t.downloadPlaceholder}
                    className="flex-1 bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-3 text-white transition-all"
                  />
                  <a href="/tools" className="md:hidden text-[#D4A017] font-semibold text-xs">
            {lang === 'es' ? 'Herramientas' : 'Tools'}
          </a>
          <button className="bg-[#D4A017] hover:bg-[#f0bc2f] transition-all text-black font-bold px-6 py-3 rounded-2xl whitespace-nowrap flex items-center gap-2">
                    <Download size={18} />
                    {t.downloadButton}
                  </button>
                </div>
              </div>

              {/* Strategic Focus */}
              <div className="bg-[#111111] border border-zinc-800 rounded-[30px] p-8">
                <h3 className="text-2xl font-bold mb-4 text-[#D4A017]">
                  {t.focusTitle}
                </h3>

                <ul className="space-y-3 text-zinc-300">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Mining Concessions
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Mining Intelligence
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Copper & Lithium Projects
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Cross-Border Advisory
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Due Diligence
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="text-[#D4A017]" size={18} />
                    Strategic Mining Assets
                  </li>
                </ul>
              </div>
            </div>

            {/* Contact Form */}
            <div className="bg-[#111111] border border-zinc-800 rounded-[36px] p-10 shadow-[0_0_60px_rgba(0,0,0,0.5)]">
              <form className="space-y-6">
                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.formName}</label>
                  <input
                    type="text"
                    placeholder={lang === 'es' ? 'Nombre completo' : 'Full name'}
                    className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                  />
                </div>

                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.formCompany}</label>
                  <input
                    type="text"
                    placeholder={lang === 'es' ? 'Empresa / Compañía' : 'Company'}
                    className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="text-sm text-zinc-400 mb-2 block">{t.formEmail}</label>
                    <input
                      type="email"
                      placeholder="correo@empresa.com"
                      className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-zinc-400 mb-2 block">{t.formPhone}</label>
                    <input
                      type="text"
                      placeholder="+56..."
                      className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.formType}</label>
                  <select className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all">
                    <option>Mining Advisory</option>
                    <option>Mining Concessions</option>
                    <option>Due Diligence</option>
                    <option>Copper Projects</option>
                    <option>Lithium Projects</option>
                    <option>Strategic Alliances</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.formMessage}</label>
                  <textarea
                    rows={5}
                    placeholder={lang === 'es' ? 'Describe su requerimiento...' : 'Describe your request...'}
                    className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all resize-none"
                  />
                </div>

                <a href="/tools" className="md:hidden text-[#D4A017] font-semibold text-xs">
            {lang === 'es' ? 'Herramientas' : 'Tools'}
          </a>
          <button
                  type="submit"
                  className="w-full bg-[#D4A017] hover:bg-[#f0bc2f] transition-all text-black font-bold py-5 rounded-2xl shadow-[0_0_40px_rgba(212,160,23,0.35)]"
                >
                  {t.formButton}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 bg-black py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div>
            <div className="text-2xl font-black tracking-[4px] mb-2">
              AMA<span className="text-[#D4A017]">.</span>
            </div>
            <div className="text-zinc-500 text-sm">Andes Mining Advisory © 2026</div>
          </div>

          <div className="flex items-center gap-6 text-zinc-400">
            <a
              href="https://www.linkedin.com/company/andes-mining-advisory-ama"
              target="_blank"
              className="hover:text-[#D4A017] transition-all border border-zinc-700 rounded-md px-2 py-1 font-bold"
            >
              in
            </a>

            <a href="mailto:octaviomoya@gmail.com" className="hover:text-[#D4A017] transition-all">
              <Mail size={22} />
            </a>

            <a href="https://wa.me/56968631097" target="_blank" className="hover:text-[#D4A017] transition-all">
              <Phone size={22} />
            </a>
          </div>
        </div>
      </footer>
    </main>
  )
}