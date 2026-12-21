import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SITE, publicPaths, articles, findEntry } from '../app/corporate/catalog.ts'
import { growthGuides } from '../app/corporate/growth-guides.ts'
import { campaigns, campaignPaths, isCampaign, measuredURL, verificationToken } from '../app/corporate/growth-policy.ts'
import { publicMetadata } from '../app/corporate/seo.ts'
let count=0
function test(name,fn){fn();count++;console.log('PASS: '+name)}
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('Canonical apex',()=>assert.equal(SITE,'https://amamining.com'))
test('39 unique public routes',()=>{assert.equal(publicPaths.length,39);assert.equal(new Set(publicPaths).size,39)})
test('12 guides, nine new',()=>{assert.equal(articles.length,12);assert.equal(growthGuides.length,9)})
test('Substantive guides and official sources',()=>growthGuides.forEach(g=>{assert.equal(findEntry('/insights/guias',g.slug),g);assert(g.sections.length>=2);assert(g.sections.every(s=>s.paragraphs.every(p=>p.length>=70)));assert(g.sources.length>0);assert(g.sources.every(s=>['www.bcn.cl','appsngmaz.sernageomin.cl','www.sernageomin.cl','portal-ayuda.tgr.cl','dataspace.copernicus.eu'].includes(new URL(s.href).hostname)));assert(g.related.every(r=>publicPaths.includes(r.href)))}))
test('Campaign paths are fixed and excluded from sitemap',()=>{assert.equal(campaigns.length,3);assert(campaignPaths.every(p=>!publicPaths.includes(p)));assert(!isCampaign('anything'));assert(read('app/comunidad/[canal]/page.tsx').includes('index:false'));assert(read('app/comunidad/[canal]/page.tsx').includes('dynamicParams=false'))})
test('SEO metadata public routes',()=>publicPaths.forEach(p=>{assert(publicMetadata(p,'x','y').robots.index);assert.equal(publicMetadata(p,'x','y').alternates.canonical,SITE+(p==='/'?'':p))}))
test('Measurement strips query and fragment',()=>{assert.equal(measuredURL(SITE+'/comunidad?token=secret#private'),SITE+'/comunidad');assert.equal(measuredURL('https://www.amamining.com/'),SITE)})
test('Public campaign measurement',()=>campaignPaths.forEach(p=>assert.equal(measuredURL(SITE+p),SITE+p)))
test('No private, API or unknown path reporting',()=>['/ama/dashboard','/ama/services','/ama/login','/api/ama/terrain/dem','/tools/ama-geo','/tools/plan-studio/polygon','/comunidad/unknown','/%61ma/dashboard'].forEach(p=>assert.equal(measuredURL(SITE+p),null)))
test('No external, non-HTTPS, Preview or userinfo URLs',()=>['https://example.com/','https://preview.vercel.app/','http://amamining.com/','https://amamining.com@evil.test/','https://x@amamining.com/','https://amamining.com:444/','bad'].forEach(p=>assert.equal(measuredURL(p),null)))
test('Opt-in and revocation guard',()=>{const s=read('app/corporate/GrowthAnalytics.tsx');assert(s.includes("getChoice()!=='accepted'"));assert(s.includes("if(choice==='accepted')"));assert(s.includes("event.type!=='pageview'"));assert(s.includes("window.addEventListener('storage'"));assert(!s.includes('track('))})
test('Analytics explicit production flag',()=>{const s=read('app/layout.tsx');assert(s.includes("AMA_ANALYTICS_ENABLED==='true'"));assert(s.includes("VERCEL_ENV==='production'"));assert(s.includes('index:false'))})
test('Search verification token guard',()=>{assert.equal(verificationToken('valid_token-123'),'valid_token-123');assert.equal(verificationToken('<script>'),undefined);assert.equal(verificationToken(undefined),undefined)})
test('Origin-only outbound referrer',()=>assert(read('next.config.ts').includes("value:'strict-origin'")))
test('Beta CTA and paid service separation',()=>{const s=read('app/corporate/GrowthPages.tsx');assert(s.includes('sin suscripción de pago'));assert(s.includes('se acuerdan por separado'));assert(s.includes('href="/ama"'))})
console.log('AMA GROWTH ENGINE: '+count+'/'+count+' TESTS PASSED')
