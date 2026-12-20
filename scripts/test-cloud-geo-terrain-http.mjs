// Anonymous HTTP preflight; does not download DEM or Sentinel, or create requests.
import assert from 'node:assert/strict'
const base=process.argv[2]
assert(base,'Usage: node scripts/test-cloud-geo-terrain-http.mjs <base URL>')
const origin=new URL(base).origin
let pass=0
async function check(label,path,status,options={}){
 const r=await fetch(new URL(path,origin),{redirect:'manual',signal:AbortSignal.timeout(30000),...options})
 assert.equal(r.status,status,label+' status; check Preview protection and environment variables')
 assert.match(r.headers.get('content-type')||'',/application\/json/i,label+' must return application JSON')
 const d=await r.json();assert(d&&typeof d==='object',label)
 if(status>=400)assert.equal(typeof d.error,'string',label+' error')
 assert.match(r.headers.get('cache-control')||'',/no-store/i)
 console.log('PASS: '+label);pass++
}
const payload=JSON.stringify([-70.35,-27.37,-70.34,-27.36])
for(const kind of ['dem','satellite']){
 const path='/api/ama/terrain/'+kind
 const post=(body,where=origin,type='application/json')=>({method:'POST',body,headers:{origin:where,'content-type':type}})
 await check(kind+' anonymous valid request',path,401,post(payload))
 await check(kind+' different origin',path,403,post(payload,'https://example.invalid'))
 await check(kind+' invalid bounds',path,400,post('[]'))
 await check(kind+' oversized input',path,413,post(' '.repeat(1001)))
 await check(kind+' unsupported content type',path,415,post(payload,origin,'text/plain'))
}
await check('Geo enabled and invalid mode rejected','/api/ama/geo/ultra?mode=invalid',400)
if(process.argv.includes('--live-geo')){
 const r=await fetch(origin+'/api/ama/geo/ultra?mode=directory',{signal:AbortSignal.timeout(30000)})
 assert.equal(r.status,200);const d=await r.json();assert(Array.isArray(d.communes)&&d.communes.length);console.log('PASS: SERNAGEOMIN commune directory');pass++
}
console.log('AMA CLOUD ANONYMOUS HTTP CHECK: '+pass+'/'+pass+' PASSED')
