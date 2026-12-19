import assert from 'node:assert/strict'
import { ROUTES, TOOL_SECTIONS, geoTab, isUUID, cloudLink, cloudIntent } from '../app/ama/experience/navigation.ts'
const tests=[]
const test=(name,fn)=>tests.push([name,fn])
const id='12345678-1234-1234-abcd-123456789abc'
test('All tool paths internal',()=>{for(const s of TOOL_SECTIONS)for(const t of s.tools)assert.match(t.href,/^\/tools(?:\/|$)/)})
test('All eight tools unique',()=>{const links=TOOL_SECTIONS.flatMap(s=>s.tools.map(t=>t.href));assert.equal(links.length,8);assert.equal(new Set(links).size,8)})
test('No unverified external route',()=>{for(const href of Object.values(ROUTES))assert.ok(href.startsWith('/')&&!href.startsWith('//'))})
test('Coordinate link selects coordinates',()=>assert.equal(geoTab('coords'),'coords'))
test('Datum link selects datum',()=>assert.equal(geoTab('datum'),'datum'))
test('Mensura link selects mensura',()=>assert.equal(geoTab('mensura'),'mensura'))
test('Unknown or repeated tab safely defaults',()=>{assert.equal(geoTab('unknown'),'coords');assert.equal(geoTab(['datum','mensura']),'coords')})
test('Project reference validated',()=>{assert.ok(isUUID(id));assert.ok(!isUUID('bad'));assert.ok(!isUUID('https://example.com'));assert.ok(!isUUID(null))})
test('Recovery deep link round trip',()=>{const u=new URL(cloudLink(id),'https://example.invalid');assert.equal(u.pathname,ROUTES.project);assert.equal(u.hash,'#ama-cloud');assert.deepEqual(cloudIntent(u.search),{open:true,id})})
test('Invalid reference opens library without selection',()=>{const u=new URL(cloudLink('../private'),'https://example.invalid');assert.deepEqual(cloudIntent(u.search),{open:true,id:null})})
test('Duplicate project and view parameters rejected',()=>{assert.deepEqual(cloudIntent('?view=cloud&project='+id+'&project='+id),{open:false,id:null});assert.deepEqual(cloudIntent('?view=cloud&view=cloud'),{open:false,id:null})})
test('Normal new project never triggers cloud loading',()=>assert.deepEqual(cloudIntent(''),{open:false,id:null}))
for(const [name,fn] of tests){fn();console.log('PASS:',name)}
console.log('AMA EXPERIENCE: '+tests.length+'/'+tests.length+' TESTS PASSED')
