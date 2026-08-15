export type Lang = 'es' | 'en'

export const translations = {
  es: {
    // Navbar
    nav: {
      home: 'Inicio',
      about: 'Nosotros',
      services: 'Servicios',
      regions: 'Regiones',
      team: 'Equipo',
      intelligence: 'Inteligencia',
      contact: 'Contacto',
    },
    // Hero - Mensaje principal actualizado
    hero: {
      label: 'Andes Mining Advisory',
      title1: 'Protegemos y',
      title2: 'maximizamos su activo',
      text: 'Asesoría integral para titulares de concesiones, inversionistas y empresas mineras. Decidimos con criterio legal, técnico y comercial en Chile, Argentina y Perú.',
      cta1: 'Proteger mi activo →',
      cta2: 'Ver servicios',
    },
    // WhyAMA - Se mantiene igual
    why: {
      title: '¿Por qué AMA?',
      text: 'Los activos mineros requieren decisiones estratégicas. AMA ayuda a empresas mineras, inversionistas y titulares de concesiones a proteger, evaluar y desarrollar activos mineros con criterio legal, técnico y comercial.',
    },
    // About - Contenido COMPLETO para la sección Nosotros
    about: {
      label: 'Sobre AMA',
      title1: 'Inteligencia Minera',
      title2: 'con Estrategia',
      text1: 'AMA es una firma de advisory minero estratégico que protege, evalúa y desarrolla activos mineros con criterio legal, técnico y comercial. Operamos en Chile, Argentina y Perú con un enfoque integral y confidencial.',
      text2: 'Trabajamos bajo estricta confidencialidad para que cada decisión sobre su activo minero sea estratégica, informada y de alto valor.',
      mission: 'Proteger y maximizar el valor de activos mineros estratégicos mediante asesoría integral que integra criterio legal, técnico y comercial para la toma de decisiones de alto impacto.',
      vision: 'Ser la firma de advisory minero de referencia en Sudamérica, reconocida por nuestra capacidad de generar valor, proteger activos y conectar oportunidades en el triángulo minero de Chile, Argentina y Perú.',
      features: [
        {
          title: 'Protección Legal',
          desc: 'Constitución, revisión y defensa estratégica de concesiones mineras con enfoque preventivo.',
        },
        {
          title: 'Maximización de Valor',
          desc: 'Valorización, negociación y brokerage de activos mineros con visión comercial estratégica.',
        },
        {
          title: 'Networking Regional',
          desc: 'Conexiones clave con inversionistas, empresas y actores estratégicos en Chile, Argentina y Perú.',
        },
        {
          title: 'Experiencia Técnica',
          desc: 'Equipo con peritaje SERNAGEOMIN, ingeniería en minas y análisis territorial especializado.',
        },
      ],
    },
    // Services - Con enfoque en problemas que resuelven
    services: {
      label: 'Servicios Estratégicos',
      title: 'Áreas de Advisory',
      text: 'Soluciones premium para compañías mineras, inversionistas y propietarios de activos estratégicos.',
      items: [
        {
          title: 'Concesiones Mineras',
          desc: 'Protección estratégica y asesoría concesional. Evitamos la pérdida de sus derechos mineros.',
        },
        {
          title: 'Due Diligence Integral',
          desc: 'Evaluación legal, técnica y territorial. Tome decisiones de inversión sin riesgos ocultos.',
        },
        {
          title: 'Brokerage Minero',
          desc: 'Intermediación confidencial de activos. Maximizamos el valor en cada negociación.',
        },
        {
          title: 'Advisory Regional',
          desc: 'Estrategia de entrada y desarrollo en Chile, Argentina y Perú con visión local.',
        },
      ],
    },
    // Regions - Ahora incluye Perú
    regions: {
      label: 'Regiones Estratégicas',
      title1: 'Chile, Argentina',
      title2: 'y Perú',
      items: [
        'San Juan – Expansión del Cobre',
        'Salta, Catamarca y Jujuy – Triángulo del Litio',
        'Antofagasta – Capital Minera de Chile',
        'Santiago – Centro Financiero y Corporativo',
        'Perú – Cobre, Oro y Plata',
      ],
    },
    // Team - Incluye asesoría técnica
    team: {
      label: 'Liderazgo',
      title: 'Equipo Fundador',
      octavio: {
        role: 'Founder & Strategic Mining Advisor',
        text: 'Especialista en concesiones mineras, protección territorial estratégica, inteligencia minera y advisory binacional.',
      },
      maria: {
        role: 'Chief Communications Officer',
        text: 'Especialista en comunicaciones corporativas, posicionamiento institucional y relaciones estratégicas.',
      },
      technical: {
        role: 'Technical Advisory',
        text: 'El equipo AMA integra peritaje SERNAGEOMIN, ingeniería en minas, análisis territorial y soporte especializado para evaluaciones técnicas.',
      },
    },
    // Contact - Incluye recurso gratuito
    contact: {
      label: 'Contacto',
      title1: 'Hablemos de',
      title2: 'su activo minero',
      text: 'Trabajamos bajo confidencialidad, visión estratégica y foco en proteger y desarrollar oportunidades mineras de alto potencial.',
      form: {
        name: 'Nombre',
        company: 'Empresa',
        email: 'Email',
        phone: 'Teléfono',
        type: 'Tipo de consulta',
        message: 'Mensaje',
        submit: 'Enviar Consulta Estratégica',
      },
      download: {
        title: '📥 Recursos Gratuitos',
        text: 'Descargue nuestro checklist "5 errores críticos al mantener concesiones mineras en Chile"',
        button: 'Descargar',
        placeholder: 'Su email para recibirlo',
      },
      focus: 'Foco Estratégico',
    },
  },
  en: {
    // Navbar
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Services',
      regions: 'Regions',
      team: 'Team',
      intelligence: 'Intelligence',
      contact: 'Contact',
    },
    // Hero
    hero: {
      label: 'Andes Mining Advisory',
      title1: 'Protect and',
      title2: 'maximize your asset',
      text: 'Comprehensive advisory for concession holders, investors and mining companies. We decide with legal, technical and commercial criteria in Chile, Argentina and Peru.',
      cta1: 'Protect my asset →',
      cta2: 'View services',
    },
    // WhyAMA
    why: {
      title: 'Why AMA?',
      text: 'Mining assets require strategic decisions. AMA helps mining companies, investors and concession holders to protect, evaluate and develop mining assets with legal, technical and commercial criteria.',
    },
    // About - Contenido COMPLETO en inglés
    about: {
      label: 'About AMA',
      title1: 'Mining Intelligence',
      title2: 'with Strategy',
      text1: 'AMA is a strategic mining advisory firm that protects, evaluates and develops mining assets with legal, technical and commercial criteria. We operate in Chile, Argentina and Peru with a comprehensive and confidential approach.',
      text2: 'We work under strict confidentiality so that every decision about your mining asset is strategic, informed and high-value.',
      mission: 'To protect and maximize the value of strategic mining assets through comprehensive advisory that integrates legal, technical and commercial criteria for high-impact decision making.',
      vision: 'To be the leading mining advisory firm in South America, recognized for our ability to generate value, protect assets and connect opportunities in the mining triangle of Chile, Argentina and Peru.',
      features: [
        {
          title: 'Legal Protection',
          desc: 'Constitution, review and strategic defense of mining concessions with a preventive approach.',
        },
        {
          title: 'Value Maximization',
          desc: 'Valuation, negotiation and brokerage of mining assets with strategic commercial vision.',
        },
        {
          title: 'Regional Networking',
          desc: 'Key connections with investors, companies and strategic players in Chile, Argentina and Peru.',
        },
        {
          title: 'Technical Expertise',
          desc: 'Team with SERNAGEOMIN expertise, mining engineering and specialized territorial analysis.',
        },
      ],
    },
    // Services
    services: {
      label: 'Strategic Services',
      title: 'Advisory Areas',
      text: 'Premium solutions for mining companies, investors and strategic asset owners.',
      items: [
        {
          title: 'Mining Concessions',
          desc: 'Strategic protection and advisory. Prevent the loss of your mining rights.',
        },
        {
          title: 'Integral Due Diligence',
          desc: 'Legal, technical and territorial evaluation. Make investment decisions with no hidden risks.',
        },
        {
          title: 'Mining Brokerage',
          desc: 'Confidential asset intermediation. Maximize value in every negotiation.',
        },
        {
          title: 'Regional Advisory',
          desc: 'Entry and development strategy in Chile, Argentina and Peru with local insight.',
        },
      ],
    },
    // Regions
    regions: {
      label: 'Strategic Regions',
      title1: 'Chile, Argentina',
      title2: 'and Peru',
      items: [
        'San Juan – Copper Expansion',
        'Salta, Catamarca & Jujuy – Lithium Triangle',
        'Antofagasta – Chile\'s Mining Capital',
        'Santiago – Financial & Corporate Hub',
        'Peru – Copper, Gold & Silver',
      ],
    },
    // Team
    team: {
      label: 'Leadership',
      title: 'Founding Team',
      octavio: {
        role: 'Founder & Strategic Mining Advisor',
        text: 'Specialist in mining concessions, strategic territorial protection, mining intelligence and cross-border advisory.',
      },
      maria: {
        role: 'Chief Communications Officer',
        text: 'Specialist in corporate communications, institutional positioning and strategic relationships.',
      },
      technical: {
        role: 'Technical Advisory',
        text: 'The AMA team integrates SERNAGEOMIN expertise, mining engineering, territorial analysis and specialized support for technical evaluations.',
      },
    },
    // Contact
    contact: {
      label: 'Contact',
      title1: "Let's talk about",
      title2: 'your mining asset',
      text: 'We work with confidentiality, strategic vision and focus on protecting and developing high-potential mining opportunities.',
      form: {
        name: 'Name',
        company: 'Company',
        email: 'Email',
        phone: 'Phone',
        type: 'Inquiry Type',
        message: 'Message',
        submit: 'Send Strategic Inquiry',
      },
      download: {
        title: '📥 Free Resources',
        text: 'Download our checklist "5 critical mistakes when maintaining mining concessions in Chile"',
        button: 'Download',
        placeholder: 'Your email to receive it',
      },
      focus: 'Strategic Focus',
    },
  },
}