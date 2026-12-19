import type { MetadataRoute } from 'next'
import { SITE } from './corporate/catalog'
export default function robots():MetadataRoute.Robots {
 // noindex must be crawlable. Actual private data continues to require auth/RLS.
 return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/ama/auth/']},sitemap:SITE+'/sitemap.xml'}
}
