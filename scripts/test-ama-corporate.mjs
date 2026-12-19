import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {SITE,services,tools,technology,articles,sections,publicPaths,findEntry,emailLink} from '../app/corporate/catalog.ts'
import {publicMetadata} from '../app/corporate/seo.ts'
let passed=0
function test(name,fn){fn();passed++;console.log('PASS: '+name)}
test('Constitution, auction, study and protection priority',()=>assert.deepEqual(services.slice(0,4).map(s=>s.slug),['constitucion-minera','remates-mineros','estudios-mineros','proteccion-activo-minero']))
test('Unique public URLs',()=>assert.equal(new Set(publicPaths).size,publicPaths.length))
test('Public only',()=>assert(publicPaths.every(x=>!/^\/(api|ama\/(dashboard|login|services|organizations|auth))/.test(x))))
test('All entries resolve',()=>sections.forEach(s=>s.entries.forEach(e=>assert.equal(findEntry(s.base,e.slug),e))))
test('Unknown entries rejected',()=>assert.equal(findEntry('/servicios','unknown'),undefined))
test('Descriptions and content',()=>sections.forEach(s=>s.entries.forEach(e=>{assert(e.description.length>=45);assert(e.intro.length>=75);assert(e.bullets.length>=3);assert(e.outcome.length>=35)})))
test('Unique titles',()=>{const titles=sections.flatMap(s=>s.entries.map(e=>e.title));assert.equal(new Set(titles).size,titles.length)})
test('Canonical URLs unique and public indexable',()=>{const results=publicPaths.map(path=>publicMetadata(path,'Title','Description'));assert.equal(new Set(results.map(x=>x.alternates.canonical)).size,publicPaths.length);assert(results.every(x=>x.robots.index===true))})
test('Root canonical uses configured host',()=>assert.equal(publicMetadata('/','Title','Desc').alternates.canonical,SITE))
test('Language alternatives only on home',()=>{assert.equal(publicMetadata('/en','Title','Desc','en').alternates.languages.en,SITE+'/en');assert.equal(publicMetadata('/ama','Title','Desc').alternates.languages,undefined)})
test('Private metadata rejected',()=>assert.throws(()=>publicMetadata('/ama/dashboard','Title','Desc')))
test('No arbitrary mailto parameter injection',()=>{const link=emailLink('Hola&bcc=other@example.com');assert.equal(new URL(link).searchParams.get('bcc'),null)})
test('Every catalog CTA references an existing public or legacy route',()=>sections.forEach(s=>s.entries.forEach(e=>{if(e.href){const route=e.href.split('?')[0];assert(publicPaths.includes(route)||['/tools/plan-studio/polygon','/tools/ama-geo','/tools/geo-tools','/tools/patentes'].includes(route))}})))
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Root default noindex, no inherited canonical',()=>{const source=read('app/layout.tsx');assert(source.includes('index:false'));assert(!source.includes('canonical:'))})
test('Sitemap generated from public allowlist',()=>assert(read('app/sitemap.ts').includes('publicPaths.map')))
test('Public entry pages share metadata',()=>['app/page.tsx','app/en/page.tsx','app/servicios/page.tsx','app/herramientas/page.tsx','app/tecnologia/page.tsx','app/ama/page.tsx','app/tools/page.tsx','app/insights/page.tsx'].forEach(path=>assert(read(path).includes('publicMetadata('))))
test('Dynamic pages enumerate only known slugs',()=>sections.forEach(s=>{const source=read('app'+s.base+'/[slug]/page.tsx');assert(source.includes('dynamicParams=false'));assert(source.includes('generateStaticParams'));assert(source.includes('notFound()'))}))
test('Corporate contact uses actual channels',()=>{const source=read('app/corporate/Corporate.tsx');assert(source.includes('href="/ama/services"'));assert(source.includes('emailLink(subject)'));assert(!source.includes('<form'))})
console.log('AMA CORPORATE: '+passed+'/'+passed+' TESTS PASSED - '+publicPaths.length+' PUBLIC URLS')
