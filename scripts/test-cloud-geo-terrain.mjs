import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBoundedJson, boundedJson, PayloadLimitError, MAX_JSON_BYTES } from '../app/api/ama/response-limits.ts'
let passed=0
async function test(name,fn){await fn();passed++;console.log('PASS: '+name)}
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
await test('Valid JSON and UTF-8',async()=>assert.deepEqual(await readBoundedJson(new Response('{"comuna":"Ñuñoa"}'),100),{comuna:'Ñuñoa'}))
await test('Reject oversized declared length',async()=>assert.rejects(readBoundedJson(new Response('{}',{headers:{'content-length':'1001'}}),1000),PayloadLimitError))
await test('Reject oversized streamed body',async()=>assert.rejects(readBoundedJson(new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('x'.repeat(600)));c.enqueue(new TextEncoder().encode('x'.repeat(600)));c.close()}})),1000),PayloadLimitError))
await test('Reject malformed JSON',async()=>assert.rejects(readBoundedJson(new Response('{'),100),SyntaxError))
await test('Bounded response, JSON and no-store',async()=>{const r=boundedJson({ok:true});assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.deepEqual(await r.json(),{ok:true})})
await test('Response budget including UTF-8 bytes',async()=>{const r=boundedJson({s:'ñ'.repeat(MAX_JSON_BYTES/2)});assert.equal(r.status,413);assert.ok((await r.text()).length<1000)})
await test('Worst-case DEM payload comfortably below platform limit',async()=>{const r=boundedJson({tiles:[{width:800,height:500,values:Array(400000).fill(-499.99)}]});assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength<MAX_JSON_BYTES)})
await test('Maximum satellite RGBA transport',async()=>{const r=boundedJson({width:768,height:768,rgba:Buffer.alloc(768*768*4).toString('base64')});assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength<MAX_JSON_BYTES)})
await test('Terrain routes guard before live upstream reads',()=>{for(const [kind,upstream] of [['dem','fromUrl('],['satellite','await findScenes(body,signal)']]){const s=source('app/api/ama/terrain/'+kind+'/route.ts');const post=s.slice(s.indexOf('export async function POST'));assert.ok(post.includes("process.env.AMA_TERRAIN_ENABLED!=='true'"));assert.ok(post.includes("req.headers.get('origin')"));assert.ok(post.indexOf("authorizeTerrain('"+kind+"')")>0);assert.ok(post.indexOf("authorizeTerrain('"+kind+"')")<post.indexOf(upstream));assert.ok(!post.includes("NODE_ENV!=='development'"))}})
await test('Hosted authentication and fail closed quota wiring',()=>{const s=source('app/api/ama/terrain/guard.ts');assert.match(s,/client\.auth\.getUser\(\)/);assert.match(s,/client\.rpc\('ama_consume_terrain_quota'/);assert.match(s,/401\)/);assert.match(s,/429\)/);assert.match(s,/503\)/)})
await test('Geo endpoints use bounded responses',()=>{for(const p of ['route.ts','details/route.ts','ultra/route.ts']){const s=source('app/api/ama/geo/'+p);assert.match(s,/readBoundedJson/);assert.match(s,/boundedJson/);assert.match(s,/AMA_GEO_ENABLED/)}})
console.log('AMA CLOUD GEO TERRAIN: '+passed+'/'+passed+' TESTS PASSED (transport and wiring; no live sources or DB)')
