import type { MetadataRoute } from 'next'
import { SITE, publicPaths } from './corporate/catalog'
export default function sitemap():MetadataRoute.Sitemap {
 return publicPaths.map(path=>({url:SITE+(path==='/'?'':path)}))
}
