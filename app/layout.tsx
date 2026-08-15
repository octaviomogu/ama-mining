import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.amamining.com'),
  title: {
    default: 'AMA Mining | Asesoría Minera Estratégica en Chile, Argentina y Perú',
    template: '%s | AMA Mining',
  },
  description:
    'Protegemos y maximizamos el valor de activos mineros estratégicos. Asesoría en concesiones, due diligence, brokerage y expansión regional en Sudamérica.',
  keywords: [
    'minería',
    'asesoría minera',
    'concesiones mineras',
    'due diligence minero',
    'brokerage minero',
    'Chile',
    'Argentina',
    'Perú',
    'litio',
    'cobre',
    'activos mineros',
    'estratégico',
    'inversión minera',
  ],
  authors: [{ name: 'AMA Mining', url: 'https://www.amamining.com' }],
  creator: 'AMA Mining',
  publisher: 'AMA Mining',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://www.amamining.com',
    siteName: 'AMA Mining',
    title: 'AMA Mining | Asesoría Minera Estratégica',
    description:
      'Protegemos y maximizamos el valor de activos mineros estratégicos en Chile, Argentina y Perú.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'AMA Mining - Strategic Mining Advisory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AMA Mining | Asesoría Minera Estratégica',
    description:
      'Protegemos y maximizamos el valor de activos mineros estratégicos en Chile, Argentina y Perú.',
    images: ['/og-image.jpg'],
    creator: '@amamining',
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  alternates: {
    canonical: 'https://www.amamining.com',
    languages: {
      'es': 'https://www.amamining.com',
      'en': 'https://www.amamining.com/en',
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}