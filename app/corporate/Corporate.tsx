import Link from 'next/link'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, MapPin, ShieldCheck, Layers, Pickaxe, FileCheck, Globe2, Mail, Phone } from 'lucide-react'
import { services, tools, technology, articles, emailLink, CONTACT_EMAIL, PHONE, WHATSAPP, SITE, type Entry } from './catalog'
import './corporate.css'

export function CorporateShell({children,english=false}:{children:ReactNode;english?:boolean}) {
 return <div className="ama-corp" lang={english?'en':'es'}>
  <a className="corp-skip" href="#contenido">{english?'Skip to content':'Ir al contenido'}</a>
  <header className="corp-header">
   <div className="corp-wrap corp-nav">
    <Link href={english?'/en':'/'} className="corp-brand" aria-label="AMA Mining">AMA<span>.</span><small>MINING · TECHNOLOGY</small></Link>
    <nav aria-label={english?'Main navigation':'Navegación principal'}>
     <Link href="/servicios">{english?'Mining services (ES)':'Servicios mineros'}</Link>
     <Link href="/tecnologia">{english?'Technology (ES)':'Tecnología'}</Link>
     <Link href="/herramientas">{english?'Tools (ES)':'Herramientas'}</Link>
     <Link href="/insights">{english?'Insights (ES)':'Conocimiento'}</Link>
     <Link href="/agua">AMA Water</Link>
    </nav>
    <div className="corp-nav-actions"><Link href={english?'/':'/en'} aria-label={english?'Español':'English'}>{english?'ES':'EN'}</Link><Link href="/ama" className="corp-btn corp-btn-gold corp-small">Mining Studio <ArrowUpRight size={16}/></Link></div>
   </div>
  </header>
  <main id="contenido">{children}</main>
  <footer className="corp-footer"><div className="corp-wrap corp-footer-grid">
   <div><Link href="/" className="corp-brand">AMA<span>.</span><small>ANDES MINING ADVISORY</small></Link><p>{english?'Mining advisory, engineering and geospatial technology.':'Asesoría minera, ingeniería y tecnología geoespacial.'}</p></div>
   <div><h2>AMA Mining</h2><Link href="/servicios/constitucion-minera">Constitución minera</Link><Link href="/servicios/remates-mineros">Remates mineros</Link><Link href="/servicios/proteccion-activo-minero">Protección de activos</Link></div>
   <div><h2>AMA Technology</h2><Link href="/ama">Mining Studio</Link><Link href="/herramientas">Herramientas</Link><Link href="/insights">Conocimiento</Link><Link href="/comunidad">Professional Beta</Link></div>
   <div><h2>{english?'Contact':'Contacto'}</h2><Link href="/contacto-profesional">Atención profesional</Link><a href={emailLink('Consulta')}>{CONTACT_EMAIL}</a><a href="tel:+56968631097">{PHONE}</a><a href="https://www.linkedin.com/company/andes-mining-advisory-ama">LinkedIn <ArrowUpRight size={14}/></a></div>
  </div><div className="corp-wrap corp-footer-bottom"><span>© AMA Mining · Andes Mining Advisory</span><Link href="/privacidad">Privacidad y medición</Link><span>Chile · Argentina · Perú</span></div></footer>
 </div>
}
export function Contact({subject='Consulta profesional'}:{subject?:string}) {
 return <section className="corp-contact" id="contacto"><div><h2>Conversemos sobre tu proyecto minero.</h2><p>Cuéntanos qué necesitas estudiar, constituir, adquirir o proteger. No incluyas expedientes ni coordenadas sensibles en el primer contacto.</p></div>
 <div className="corp-action-stack"><Link href="/ama/services" prefetch={false} className="corp-btn corp-btn-gold">Solicitar atención en AMA <ArrowRight size={18}/></Link><a href={emailLink(subject)} className="corp-btn corp-btn-outline"><Mail size={17}/> Contactar por correo</a><a href={WHATSAPP} className="corp-text-link"><Phone size={16}/> WhatsApp {PHONE}</a><small>La solicitud en AMA requiere iniciar sesión. El correo y WhatsApp abren tu aplicación de contacto.</small></div></section>
}
export function EntryGrid({base,entries}:{base:string;entries:readonly Entry[]}) {
 return <div className="corp-grid">{entries.map((entry)=><article key={entry.slug} className="corp-card"><h3>{entry.title}</h3><p>{entry.description}</p><Link href={base+'/'+entry.slug} className="corp-text-link">Conocer más <ArrowRight size={17}/></Link></article>)}</div>
}
export function Home() {
 return <CorporateShell>
  <section className="corp-hero">
   <div className="corp-hero-picture"><Image src="/images/mining-about.png" alt="Paisaje y operación minera" fill sizes="100vw" priority className="corp-hero-image"/></div>
   <div className="corp-wrap corp-hero-inner">
    <div className="corp-hero-copy"><p className="corp-kicker">ANDES MINING ADVISORY</p><h1>Constituimos concesiones mineras. <em>Protegemos su valor.</em></h1><p className="corp-lead">Asesoría jurídica, ingeniería y tecnología para concesiones mineras, remates, inversión y protección de derechos. Desde el estudio del territorio hasta la gestión de tu proyecto.</p>
     <div className="corp-actions"><Link href="/servicios/constitucion-minera" className="corp-btn corp-btn-gold">Constituir una concesión <ArrowRight size={19}/></Link><Link href="/ama" className="corp-btn corp-btn-outline">Explorar Mining Studio <ArrowUpRight size={18}/></Link><Link href="/agua" className="corp-btn corp-btn-outline" style={{borderColor:"#83E3DF",color:"#83E3DF"}}>AMA Water <ArrowUpRight size={18}/></Link></div>
     <Link href="/contacto-profesional" className="corp-text-link">Solicitar asesoría profesional <ArrowRight size={16}/></Link>
    </div>
    <div className="corp-hero-caption"><MapPin size={16}/> Chile · Asesoría estratégica regional</div>
   </div>
  </section>
  <div className="corp-wrap">
   <section className="corp-quick" aria-label="Áreas clave">
    {[
      {icon:Pickaxe,title:'Constituir',desc:'Exploración y explotación',href:'/servicios/constitucion-minera'},
      {icon:Globe2,title:'Estudiar y adquirir',desc:'Diagnóstico y remates',href:'/servicios/remates-mineros'},
      {icon:ShieldCheck,title:'Proteger',desc:'Gestión de derechos mineros',href:'/servicios/proteccion-activo-minero'},
      {icon:Layers,title:'Digitalizar',desc:'Ingeniería y tecnología',href:'/ama'},
    ].map(({icon:Icon,title,desc,href})=><Link href={href} key={title}><Icon size={24}/><span><strong>{title}</strong><small>{desc}</small></span><ArrowRight size={16}/></Link>)}
   </section>
   <section className="corp-section"><div className="corp-section-heading"><div><p className="corp-kicker">AMA MINING</p><h2>Soluciones para todo el ciclo del activo minero.</h2></div><p>Trabajamos con titulares, empresas, inversionistas y profesionales. Integramos la perspectiva legal, técnica y comercial.</p></div>
    <EntryGrid base="/servicios" entries={services}/>
   </section>
   <section className="corp-tech"><div className="corp-tech-copy"><p className="corp-kicker">AMA TECHNOLOGY</p><h2>Ingeniería avanzada. Simple de usar.</h2><p>AMA Mining Studio integra la preparación de proyectos, planos, geodesia, catastro y análisis territorial en un espacio de trabajo. Diseñado para profesionales de la minería.</p><div className="corp-actions"><Link className="corp-btn corp-btn-gold" href="/ama">Conocer la plataforma <ArrowRight size={18}/></Link><Link className="corp-btn corp-btn-outline" href="/herramientas">Ver herramientas</Link><Link className="corp-btn corp-btn-outline" href="/agua">AMA Water · Chile</Link></div></div><div className="corp-tech-list">
    {[{label:'Proyecto y planos',href:'/servicios/planos-mineros',icon:FileCheck},{label:'Geodesia y mensura',href:'/herramientas/transformador-datum',icon:MapPin},{label:'Catastro y análisis territorial',href:'/herramientas/catastro-minero',icon:Globe2},{label:'Relieve 3D y topografía',href:'/tecnologia/ama-terrain',icon:Layers}].map(({label,href,icon:Icon})=><Link href={href} key={label}><Icon size={23}/><span>{label}</span><ArrowUpRight size={18}/></Link>)}
   </div></section>
   <section className="corp-section"><div className="corp-section-heading"><div><p className="corp-kicker">CONOCIMIENTO</p><h2>Antes de tomar una decisión minera.</h2></div><Link href="/insights" className="corp-text-link">Ver todas las guías <ArrowRight size={17}/></Link></div><EntryGrid base="/insights/guias" entries={articles.slice(0,3)}/></section>
   <section className="corp-contact"><div><h2>Prueba AMA Mining Studio Professional Beta.</h2><p>Explora las herramientas sin suscripción y ayúdanos a mejorar con tu experiencia profesional.</p></div><Link className="corp-btn corp-btn-gold" href="/comunidad">Conocer la beta <ArrowRight size={18}/></Link></section>
   <section className="corp-section" id="equipo"><div className="corp-section-heading"><div><p className="corp-kicker">EQUIPO</p><h2>Experiencia especializada.</h2></div><p>Trabajamos con profesionales jurídicos y técnicos según las necesidades de cada proyecto.</p></div>
   <div className="corp-team"><article><Image src="/images/octavio.png" alt="Octavio Moya" width={240} height={300}/><div><h3>Octavio Moya</h3><p className="corp-role">CEO · Asesoría minera estratégica</p><p>Constitución, gestión y protección de concesiones, estudios y estrategia de activos mineros.</p></div></article><article><Image src="/images/mariapaz.png" alt="María Paz Rivas" width={240} height={300}/><div><h3>María Paz Rivas</h3><p className="corp-role">Comunicaciones y posicionamiento</p><p>Comunicación corporativa, relaciones estratégicas y crecimiento de AMA Technology.</p></div></article></div></section>
   <Contact/>
  </div>
 </CorporateShell>
}
export function IndexPage({title,description,base,entries}:{title:string;description:string;base:string;entries:readonly Entry[]}) {
 return <CorporateShell><div className="corp-wrap corp-inner"><Link href="/" className="corp-breadcrumb">Inicio / AMA</Link><header className="corp-intro"><h1>{title}</h1><p>{description}</p></header><EntryGrid base={base} entries={entries}/><Contact/></div></CorporateShell>
}
export function DetailPage({base,entry}:{base:string;entry:Entry}) {
 const index = base.startsWith('/insights')?'/insights':base
 const label = index==='/servicios'?'Servicios mineros':index==='/herramientas'?'Herramientas':index==='/tecnologia'?'Tecnología':'Conocimiento'
 const crumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Inicio',item:SITE},{'@type':'ListItem',position:2,name:label,item:SITE+index},{'@type':'ListItem',position:3,name:entry.title,item:SITE+base+'/'+entry.slug}]}
 return <CorporateShell><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(crumbs).replace(/</g,'\\u003c')}}/><div className="corp-wrap corp-inner"><div className="corp-breadcrumb"><Link href="/">Inicio</Link> / <Link href={index}>{label}</Link></div><article className="corp-detail"><div><h1>{entry.title}</h1><p className="corp-lead">{entry.intro}</p><h2>{index==='/servicios'?'Ámbitos de trabajo':'Qué revisar'}</h2><ul>{entry.bullets.map(item=><li key={item}>{item}</li>)}</ul>{entry.sections?.map(section=><section className="corp-guide-section" key={section.title}><h2>{section.title}</h2>{section.paragraphs.map(p=><p key={p}>{p}</p>)}</section>)}{entry.sources&&<section className="corp-guide-section"><h2>Fuentes para verificar</h2><ul>{entry.sources.map(source=><li key={source.href}><a href={source.href} rel="noopener noreferrer" target="_blank">{source.title}</a></li>)}</ul></section>}{entry.related&&<section className="corp-guide-section"><h2>Continúa tu estudio</h2><ul>{entry.related.map(link=><li key={link.href}><Link href={link.href}>{link.title}</Link></li>)}</ul></section>}</div><aside className="corp-result"><h2>{index==='/servicios'?'Resultado esperado':'Alcance'}</h2><p>{entry.outcome}</p>{entry.href&&<Link href={entry.href} className="corp-btn corp-btn-gold">{entry.cta||'Explorar herramienta'} <ArrowRight size={18}/></Link>}<Link href="/ama/services" prefetch={false} className="corp-btn corp-btn-outline">Solicitar asistencia</Link></aside></article><Contact subject={entry.title}/></div></CorporateShell>
}
export function EnglishHome() {
 return <CorporateShell english><div className="corp-wrap corp-inner"><p className="corp-kicker">ANDES MINING ADVISORY</p><header className="corp-intro"><h1>Mining concessions, asset protection and geospatial technology.</h1><p>Legal and technical advisory for mining concession holders, companies and investors. We help evaluate opportunities, mining concession auctions and asset portfolios, and coordinate professional mining services.</p><div className="corp-actions"><a className="corp-btn corp-btn-gold" href={emailLink('Mining advisory')}>Contact our team <ArrowRight size={18}/></a><Link className="corp-btn corp-btn-outline" href="/ama">Explore Mining Studio (Spanish)</Link></div></header><div className="corp-grid">{[
 ['Mining concession development','Preliminary territorial review, supporting documentation and coordination of legal and technical work.','/servicios/constitucion-minera'],
 ['Mining auctions and asset studies','Review available records, territory and investment considerations before deciding whether to participate.','/servicios/remates-mineros'],
 ['Strategic asset protection','Portfolio monitoring, concession records, deadlines and risk identification.','/servicios/proteccion-activo-minero'],
 ['Mining engineering and geospatial tools','Plans, coordinate conversion, cadastre and terrain analysis for professional review.','/herramientas'],
 ].map(([title,description,href])=><article className="corp-card" key={title}><h2>{title}</h2><p>{description}</p><Link className="corp-text-link" href={href}>Details in Spanish <ArrowRight size={17}/></Link></article>)}</div><section className="corp-contact"><div><h2>Contact AMA Mining</h2><p>Chile, Argentina and Peru. Please do not include confidential project documents in your first contact.</p></div><a href={emailLink('Mining advisory')} className="corp-btn corp-btn-gold">Email our team <Mail size={18}/></a></section></div></CorporateShell>
}
export function OrganizationData(){
 const record={'@context':'https://schema.org','@type':'Organization',name:'Andes Mining Advisory',alternateName:'AMA Mining',url:SITE,email:CONTACT_EMAIL,telephone:'+56968631097',sameAs:['https://www.linkedin.com/company/andes-mining-advisory-ama']}
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(record).replace(/</g,'\\u003c')}}/>
}
