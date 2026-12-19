import type { Metadata } from 'next'
import { SITE, publicPaths } from './catalog'

export const publicRobots = { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' as const } }
export function publicMetadata(path:string,title:string,description:string,language:'es'|'en'='es'):Metadata {
 if (!publicPaths.includes(path)) throw new Error('Invalid public path')
 const url = SITE + (path==='/'?'':path)
 const home = path==='/' || path==='/en'
 return {
  title:{absolute:title+' | AMA Mining'},description,robots:publicRobots,
  alternates:{canonical:url,...(home?{languages:{es:SITE,en:SITE+'/en','x-default':SITE}}:{})},
  openGraph:{type:'website',url,title,description,siteName:'AMA Mining',locale:language==='es'?'es_CL':'en_US',images:[{url:'/images/mining-about.png',alt:'AMA Mining'}]},
  twitter:{card:'summary_large_image',title,description,images:['/images/mining-about.png']},
 }
}
