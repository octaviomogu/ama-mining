import type { Metadata } from 'next'
import { Suspense } from 'react'
import { GrowthAnalytics } from './corporate/GrowthAnalytics'
import { verificationToken } from './corporate/growth-policy'
import './globals.css'
import { SITE } from './corporate/catalog'

// Private and legacy routes stay out of search by default. Public pages opt in explicitly.
export const metadata: Metadata = {
 metadataBase:new URL(SITE),
 title:{default:'AMA Mining | Consultoría y tecnología minera',template:'%s | AMA Mining'},
 description:'Constitución, estudios y protección de activos mineros. Ingeniería y tecnología geoespacial.',
 robots:{index:false,follow:false,googleBot:{index:false,follow:false}},
 icons:{icon:'/favicon.ico',shortcut:'/favicon.ico',apple:'/apple-touch-icon.png'},
 manifest:'/site.webmanifest',
 ...(verificationToken(process.env.AMA_GOOGLE_SITE_VERIFICATION)?{verification:{google:verificationToken(process.env.AMA_GOOGLE_SITE_VERIFICATION)}}:{}),
}
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
 return <html lang="es"><body>{children}{process.env.AMA_ANALYTICS_ENABLED==='true'&&process.env.VERCEL_ENV==='production'&&<Suspense fallback={null}><GrowthAnalytics/></Suspense>}</body></html>
}
