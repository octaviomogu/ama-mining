import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildQuery,parsePage,parseBBox,roundedBBox,chosenCommune,objectId,PAGE_MAP,PAGE_SEARCH,MAX_MAP_PAGES,OUT_FIELDS,QueryError} from '../app/tools/lib/geo-engine/ultra.ts'
import {UltraCache} from '../app/tools/lib/geo-engine/ultra-cache.ts'

let passed=0
function test(name,fn){fn();passed++;console.log('PASS: '+name)}
const filter={types:'EXPLORACION,EXPLOTACION',states:'CONSTITUIDA,EN TRAMITE'}
const spec=(mode,extra={})=>buildQuery(new URLSearchParams({mode,...filter,...extra}))
const bbox='-73.2,-36.9,-72.9,-36.6'
const attr=id=>({attributes:{OBJECTID:id,NOMBRE:'PRUEBA'}})
const f=id=>({type:'Feature',properties:{OBJECTID:id},geometry:{type:'Polygon',coordinates:[[[-73,-36],[-72.9,-36],[-72.9,-36.1],[-73,-36]]]}})
const geo=(features,exceededTransferLimit=false)=>({type:'FeatureCollection',features,exceededTransferLimit})
test('Exact commune filter with no regional assumption',()=>assert.match(spec('search',{commune:'PUERTO VARAS'}).params.get('where'),/COMUNA = 'PUERTO VARAS'/))
test('Apostrophe escaped in commune',()=>assert.match(spec('search',{commune:"O'HIGGINS"}).params.get('where'),/O''HIGGINS/))
test('SQL operators and wildcard rejected',()=>{for(const q of ["a%","a_","x;drop","x=1"])assert.throws(()=>spec('search',{q}),QueryError)})
test('Field allowlist',()=>assert.throws(()=>spec('search',{q:'AAA',field:'REGION'}),QueryError))
test('Type and status validation',()=>assert.throws(()=>spec('viewport',{bbox,types:"EXPLOTACION,invalid"}),QueryError))
test('Search is attribute-only and by prefix',()=>{const p=spec('search',{q:'aguila'}).params;assert.equal(p.get('returnGeometry'),'false');assert(p.get('where').includes("NOMBRE LIKE 'AGUILA%'"))})
test('Unconstrained national search blocked',()=>assert.throws(()=>spec('search'),QueryError))
test('Map geometry query is bounded and exact',()=>{const p=spec('viewport',{bbox}).params;assert.equal(p.get('geometry'),bbox);assert.equal(p.get('returnGeometry'),'true');assert.equal(p.get('outSR'),'4326');assert.equal(p.get('maxAllowableOffset'),null);assert.equal(p.get('geometryPrecision'),null)})
test('Viewport rejects large or invalid areas',()=>{for(const b of ['-75,-45,-70,-40','0,0,0,0','-73,, -72,-36','-73,-36,-74,-35','-73,5,-72,6'])assert.throws(()=>parseBBox(b),QueryError)})
test('Cache bbox rounding outward',()=>assert.deepEqual(roundedBBox([-73.12345,-36.55555,-73.11111,-36.12345]),[-73.1235,-36.5556,-73.1111,-36.1234]))
test('Invalid page offsets rejected',()=>{assert.throws(()=>spec('viewport',{bbox,offset:'1'}));assert.throws(()=>spec('viewport',{bbox,offset:String(PAGE_MAP*MAX_MAP_PAGES)}));assert.throws(()=>spec('search',{q:'AAA',offset:'99999'}))})
test('Map page advances predictably',()=>{const d=parsePage(spec('viewport',{bbox}),geo(Array.from({length:PAGE_MAP},(_,i)=>f(i+1))));assert.equal(d.nextOffset,PAGE_MAP);assert.equal(d.limited,true)})
test('Short page with upstream transfer flag retains pagination',()=>{const d=parsePage(spec('viewport',{bbox}),geo([f(1)],true));assert.equal(d.nextOffset,PAGE_MAP)})
test('Last allowed map page reports incomplete',()=>{const d=parsePage(spec('viewport',{bbox,offset:String(PAGE_MAP*(MAX_MAP_PAGES-1))}),geo([f(1)],true));assert.equal(d.nextOffset,null);assert.equal(d.limited,true)})
test('Empty terminal page is complete',()=>{const d=parsePage(spec('viewport',{bbox}),geo([]));assert.equal(d.limited,false);assert.equal(d.nextOffset,null)})
test('Search pages contain attributes only',()=>{const d=parsePage(spec('search',{commune:'VALDIVIA'}),{features:Array.from({length:PAGE_SEARCH},(_,i)=>attr(i+1))});assert.equal(d.rows.length,PAGE_SEARCH);assert.equal(d.nextOffset,PAGE_SEARCH);assert.equal(d.collection,undefined)})
test('Bad geometry and mismatched OID rejected',()=>{assert.throws(()=>parsePage(spec('viewport',{bbox}),geo([{...f(1),geometry:{type:'Point',coordinates:[0,0]}}])));assert.throws(()=>parsePage(spec('feature',{id:'1'}),geo([f(2)])))})
test('Single feature preserves original coordinates',()=>{const d=parsePage(spec('feature',{id:'1'}),geo([f(1)]));assert.deepEqual(d.collection.features[0].geometry,f(1).geometry)})
test('Extent is source-derived and in geographic degrees',()=>{const d=parsePage(spec('extent',{commune:'VALDIVIA'}),{count:10,extent:{xmin:-73.3,ymin:-40,xmax:-73,ymax:-39.7}});assert.deepEqual(d.extent,[-73.3,-40,-73,-39.7]);assert.equal(parsePage(spec('extent',{commune:'VALDIVIA'}),{count:0,extent:null}).extent,null)})
test('Directory distinct nongeometry and bounded',()=>{const q=spec('directory');assert.equal(q.params.get('returnGeometry'),'false');assert.equal(q.params.get('returnDistinctValues'),'true');const d=parsePage(q,{features:[{attributes:{COMUNA:'VALDIVIA'}},{attributes:{COMUNA:'VALDIVIA'}},{attributes:{COMUNA:'PUERTO VARAS'}}]});assert.deepEqual(d.communes,['PUERTO VARAS','VALDIVIA'])})
test('Choose exact source spelling',()=>assert.equal(chosenCommune('nuble',['ÑUBLE']),'ÑUBLE'))
test('OID strictly positive integer',()=>{assert.equal(objectId('123'),123);assert.equal(objectId('1e4'),null);assert.equal(objectId(-1),null);assert.equal(objectId('9999999999999999'),null)})
test('No RUT or additional sensitive attributes requested',()=>assert(!OUT_FIELDS.includes('RUT')))
test('Caching scoped to public viewport/directory only',()=>{assert.equal(spec('viewport',{bbox}).cacheSeconds,120);assert.equal(spec('search',{commune:'VALDIVIA'}).cacheSeconds,0);assert.equal(spec('feature',{id:'1'}).cacheSeconds,0);assert.equal(spec('viewport',{bbox,refresh:'1'}).refresh,true)})
test('Cache TTL and LRU eviction',()=>{let now=0;const c=new UltraCache(100,2,()=>now);c.set('a','a',2);c.set('b','b',2);assert.equal(c.get('a'),'a');c.set('c','c',2);assert.equal(c.get('b'),undefined);now=2000;assert.equal(c.get('a'),undefined);assert.equal(c.get('c'),undefined)})
test('Cache size cap',()=>{const c=new UltraCache(8,5,()=>0);c.set('a','12345',2);assert.equal(c.get('a'),undefined);c.set('b','1234',2);assert.equal(c.get('b'),'1234');c.set('c','1',2);assert.equal(c.get('b'),undefined)})
test('Upstream failures cannot masquerade as empty result',()=>{assert.throws(()=>parsePage(spec('search',{commune:'VALDIVIA'}),{error:{message:'timeout'}}));assert.throws(()=>parsePage(spec('viewport',{bbox}),{}))})
const viewer=readFileSync(new URL('../app/tools/components/geo/CadastreViewer.tsx',import.meta.url),'utf8')
test('Isolated API, navigation and cancellation guards',()=>{assert(viewer.includes('/api/ama/geo/ultra'));assert(viewer.includes("m.on('moveend',snapshot)"));assert(viewer.includes('mapRequest.current?.abort()'));assert(viewer.includes('c.signal.aborted'));assert(viewer.includes('MAX_MAP_PAGES'))})
console.log('AMA GEO ULTRA: '+passed+'/'+passed+' TESTS PASSED')
