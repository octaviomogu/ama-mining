// Runs in the real repository with existing proj4, polygon-clipping and AMA Core.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeCandidate,createDesignProject,assertDesignerProject,encodeTransfer,decodeTransfer,rectangleFromCorners,TRANSFER_MAX_AGE} from '../app/tools/lib/claim-designer/design.ts'
import {buildInitialDraft} from '../app/tools/lib/claim-designer/draft.ts'
import {generateProject,isGenerationCurrent} from '../app/tools/lib/ama-core/index.ts'
import {parseProject} from '../app/tools/lib/project-engine/index.ts'
let passed=0
function test(name,fn){fn();passed++;console.log('PASS: '+name)}
const rect=(lat,lng,dLat=.004,dLng=.006)=>rectangleFromCorners({lat,lng},{lat:lat+dLat,lng:lng+dLng})
const a=makeCandidate(rect(-41.31,-72.81),'exploration','cover')
const e=makeCandidate(rect(-27.36,-70.31,.0003,.0003),'exploitation-single','cover')
const g=makeCandidate(rect(-36.82,-73.12,.014,.018),'exploitation-group','cover')
const fields={court:'',applicant:'',nationality:'',address:'',profession:'',marital:'',representative:'',province:'',place:'',priorRight:''}
const p=createDesignProject(a,'AMA EXPLORACION','Puerto Varas')
const single=createDesignProject(e,'AMA EXPLOTACION')
const group=createDesignProject(g,'AMA GRUPO')
test('West/north: PSAD56 UTM 18S',()=>assert.deepEqual(a.crs,{datum:'PSAD56',zone:'18S'}))
test('East/north: PSAD56 UTM 19S',()=>assert.deepEqual(e.crs,{datum:'PSAD56',zone:'19S'}))
test('South: SAD69',()=>assert.equal(makeCandidate(rect(-45.57,-72.12),'exploration','cover').crs.datum,'SAD69'))
test('Original drawing preserved',()=>{assert.equal(a.raw.length,4);assert(p.notes.includes(JSON.stringify(a.raw)));assert(a.fit.covers)})
test('Two-zone or latitude boundary blocked',()=>{assert.throws(()=>makeCandidate(rect(-40,-72.002,.003,.004),'exploration','cover'));assert.throws(()=>makeCandidate(rect(-43.502,-73,.004,.006),'exploration','cover'))})
test('Noncontinental geometry blocked',()=>assert.throws(()=>makeCandidate(rect(-15,-70),'exploration','cover')))
test('Self-intersecting drawing rejected',()=>{const [w,x,y,z]=rect(-41.31,-72.81);assert.throws(()=>makeCandidate([w,y,x,z],'exploration','cover'))})
test('Pedimento center and classification',()=>{assert.equal(p.classification.stage,'pedimento');assert.equal(p.geometry.points[0].kind,'midpoint');assert.equal(p.geometry.points[0].east,a.fit.east);assert.equal(p.geometry.points[0].north,a.fit.north);assertDesignerProject(p)})
test('Manifestacion point and type',()=>{assert.equal(single.classification.stage,'manifestacion');assert.equal(single.geometry.points[0].kind,'interest');assert.equal(single.metadata.concessionType,'exploitation');assertDesignerProject(single)})
test('Group tiles validated by AMA integrity',()=>{assert.equal(group.geometry.claims.length,g.fit.count);assert(group.geometry.claims.length>=2);assertDesignerProject(group)})
test('Proposal preview is recomputed from original clicks',()=>{const clone=structuredClone(a);clone.fit.east+=10000;const x=createDesignProject(clone,'TEST');assert.equal(x.geometry.points[0].east,a.fit.east)})
test('Transmission round trip same original coordinates',()=>{const x=decodeTransfer(encodeTransfer(p,1000),1001);assert.deepEqual(x,p);assert.deepEqual(parseProject(JSON.stringify(x)),p)})
test('Expired transfer blocked',()=>assert.throws(()=>decodeTransfer(encodeTransfer(p,1000),1000+TRANSFER_MAX_AGE+1)))
test('Tampered area, center, stage and CRS blocked',()=>{for(const modify of [q=>q.metadata.declaredHectares+=1,q=>q.geometry.points[0].east+=10,q=>q.classification.stage='constituted',q=>q.crs.datum='WGS84']){const q=structuredClone(p);modify(q);assert.throws(()=>assertDesignerProject(q))}})
test('No automatic update of the original project',()=>{const x=createDesignProject(a,'TEST2');assert.notEqual(x.id,p.id);assert.equal(p.metadata.name,'AMA EXPLORACION')})
for(const q of [p,single,group])test('Core, map, plan and SHP layers: '+q.classification.mode,()=>{
 const result=generateProject(q)
 assert.equal(result.integrity.status,'ready');assert(result.integrity.data.valid)
 assert.equal(result.regulatory.status,'ready');assert.notEqual(result.regulatory.data.status,'fail')
 assert.equal(result.map.status,'ready');assert.equal(result.plan.status,'ready');assert.equal(result.shapefile.status,'ready')
 assert(result.shapefile.data.some(layer=>layer.id===(q.classification.mode==='exploration'?'midpoint':'interest')))
 assert(isGenerationCurrent(result,q))
})
test('Editable pedimento draft with unresolved legal fields',()=>{const d=buildInitialDraft(p,fields);assert(d.includes('PEDIMENTO MINERO'));assert(d.includes('[PROVINCIA PENDIENTE]'));assert(d.includes('NO PRESENTAR'));assert(d.includes(p.geometry.points[0].east.toFixed(2)))})
test('Manifestacion group draft: no invented discovery or prior right',()=>{const d=buildInitialDraft(group,fields);assert(d.includes('MANIFESTACIÓN MINERA'));assert(d.includes(String(group.geometry.claims.length)+' pertenencia'));assert(d.includes('NO DECLARADOS POR AMA'));assert(d.includes('CONFIRMAR SI CORRESPONDE Y ACREDITAR'))})
test('Explicit transfer, stale snapshot and provisional export guards',()=>{
 const viewer=readFileSync(new URL('../app/tools/components/geo/ClaimDesigner.tsx',import.meta.url),'utf8')
 const studio=readFileSync(new URL('../app/tools/plan-studio/polygon/page.tsx',import.meta.url),'utf8')
 const writer=readFileSync(new URL('../app/tools/lib/shp-engine/writer.ts',import.meta.url),'utf8')
 assert(viewer.includes('sessionStorage.setItem(TRANSFER_KEY,data)'));assert(viewer.includes('!candidate||!accept'))
 assert(studio.includes('sessionStorage.removeItem(TRANSFER_KEY)'));assert(studio.includes('if (isDesignerProject(output)) assertDesignerProject(output)'))
 assert(writer.includes('if (cartographicDraft) assertDesignerProject(project)'));assert(writer.includes('PRELIMINARY_CARTOGRAPHIC_DESIGN'))
})
console.log('AMA CLAIM DESIGNER INTEGRATION: '+passed+'/'+passed+' TESTS PASSED')
