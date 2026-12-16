// Local server must be running with AMA_TERRAIN_ENABLED=true.
import assert from 'node:assert/strict'
const origin='http://localhost:3000'
const endpoint=origin+'/api/ama/terrain/satellite'
const headers={'Origin':origin,'Content-Type':'application/json'}
const request=(body,h=headers)=>fetch(endpoint,{method:'POST',headers:h,body:JSON.stringify(body),signal:AbortSignal.timeout(110000)})
const invalid=await request([])
if(invalid.status===404)throw new Error('AMA_TERRAIN_ENABLED=true required. Restart local server.')
assert.equal(invalid.status,400);console.log('PASS: Invalid extent rejected')
const blocked=await request([],{'Content-Type':'application/json'})
assert.equal(blocked.status,403);console.log('PASS: Missing origin blocked')
const publicExtent=[-72.84,-41.30,-72.83,-41.29]
const response=await request(publicExtent),data=await response.json()
if(!response.ok)throw new Error('Satellite request '+response.status+': '+data.error)
assert.ok(data.width>0&&data.height>0&&data.width<=768&&data.height<=768)
assert.equal(Buffer.from(data.rgba,'base64').length,data.width*data.height*4)
assert.ok(data.coverage>=.95)
console.log('PASS: Live Sentinel-2 RGB response')
console.log(JSON.stringify({scene:data.sceneId,date:data.date,cloud:data.cloud,coverage:data.coverage,width:data.width,height:data.height,displayMeters:data.displayMeters,attribution:data.attribution},null,2))
console.log('AMA SATELLITE LIVE TEST OK')
