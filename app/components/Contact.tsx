'use client'

import { Mail, Phone, Download, CheckCircle } from 'lucide-react'

interface ContactProps {
  t: any
}

export default function Contact({ t }: ContactProps) {
  return (
    <section id="contact" className="py-32 bg-[#050505] relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-[#D4A017]/10 to-transparent" />

      <div className="relative max-w-6xl mx-auto px-6 lg:px-10">
        <div className="text-center mb-16">
          <div className="uppercase tracking-[5px] text-[#D4A017] text-sm mb-4 font-semibold">
            {t.contact.label}
          </div>

          <h2 className="text-5xl md:text-7xl font-black leading-tight mb-8">
            {t.contact.title1}
            <span className="block text-[#D4A017]">{t.contact.title2}</span>
          </h2>

          <p className="text-zinc-300 text-xl leading-relaxed max-w-3xl mx-auto">
            {t.contact.text}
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
                  <div className="text-zinc-400 text-sm">{t.contact.form.phone}</div>
                  <div className="text-xl font-semibold">+56 9 6863 1097</div>
                </div>
              </div>
            </div>

            {/* Free Resource Download */}
            <div className="bg-[#111111] border border-zinc-800 rounded-[30px] p-8">
              <h3 className="text-2xl font-bold mb-4 text-[#D4A017]">
                {t.contact.download.title}
              </h3>
              <p className="text-zinc-300 mb-6">
                {t.contact.download.text}
              </p>
              <div className="flex gap-3">
                <input
                  type="email"
                  placeholder={t.contact.download.placeholder}
                  className="flex-1 bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-3 text-white transition-all"
                />
                <button className="bg-[#D4A017] hover:bg-[#f0bc2f] transition-all text-black font-bold px-6 py-3 rounded-2xl whitespace-nowrap flex items-center gap-2">
                  <Download size={18} />
                  {t.contact.download.button}
                </button>
              </div>
            </div>

            {/* Strategic Focus */}
            <div className="bg-[#111111] border border-zinc-800 rounded-[30px] p-8">
              <h3 className="text-2xl font-bold mb-4 text-[#D4A017]">
                {t.contact.focus}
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
                <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.name}</label>
                <input
                  type="text"
                  placeholder={t.contact.form.name}
                  className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.company}</label>
                <input
                  type="text"
                  placeholder={t.contact.form.company}
                  className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.email}</label>
                  <input
                    type="email"
                    placeholder="correo@empresa.com"
                    className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                  />
                </div>

                <div>
                  <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.phone}</label>
                  <input
                    type="text"
                    placeholder="+56..."
                    className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.type}</label>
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
                <label className="text-sm text-zinc-400 mb-2 block">{t.contact.form.message}</label>
                <textarea
                  rows={5}
                  placeholder={t.contact.form.message}
                  className="w-full bg-black border border-zinc-700 focus:border-[#D4A017] outline-none rounded-2xl px-5 py-4 text-white transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#D4A017] hover:bg-[#f0bc2f] transition-all text-black font-bold py-5 rounded-2xl shadow-[0_0_40px_rgba(212,160,23,0.35)]"
              >
                {t.contact.form.submit}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}