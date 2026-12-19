import assert from 'node:assert/strict'
import {boundsOf,rectangle,fitRectangle,initialDimensions} from '../app/tools/lib/claim-designer/dimensions.ts'
let n=0;function test(name,fn){fn();n++;console.log('PASS: '+name)}
const b=(w,h,e=500000,n=5500000)=>({minEast:e,maxEast:e+w,minNorth:n,maxNorth:n+h})
const close=(a,b)=>assert(Math.abs(a-b)<1e-6)
test('Exploration minimum and module',()=>{assert(!initialDimensions('exploration',999,1000));assert(initialDimensions('exploration',1000,1000));assert(!initialDimensions('exploration',1100,1000))})
test('Initial ratio 5:1, not final 15:1',()=>{assert(initialDimensions('exploration',5000,1000));assert(!initialDimensions('exploration',6000,1000))})
test('Exploration cap 5000 hectares and max side',()=>{assert(initialDimensions('exploration',10000,5000));assert(!initialDimensions('exploration',10000,6000));assert(!initialDimensions('exploration',16000,4000))})
test('Individual exploitation 1-10 ha',()=>{assert(initialDimensions('exploitation-single',100,100));assert(initialDimensions('exploitation-single',500,200));assert(!initialDimensions('exploitation-single',500,300));assert(!initialDimensions('exploitation-single',1000,100))})
test('Initial manifestacion group cap',()=>{assert(initialDimensions('exploitation-group',4000,2500));assert(!initialDimensions('exploitation-group',4100,2500));assert(!initialDimensions('exploitation-group',100,100))})
test('Example 188.16 to 200 ha',()=>{const f=fitRectangle(b(1920,980),'exploration','cover');assert(f);assert.equal(f.width,2000);assert.equal(f.height,1000);close(f.hectares,200);assert(f.covers)})
test('West/center exact rounding',()=>{const f=fitRectangle(b(998,998,500003,5500003),'exploration','cover');assert(f);assert.equal(f.east%10,0);assert.equal(f.north%10,0);assert(f.minEast<=500003);assert(f.maxEast>=501001)})
test('Round center without clipping in cover policy',()=>{const f=fitRectangle(b(1000,1000,500003,5500003),'exploration','cover');assert(f);assert(f.width>=2000&&f.height>=2000)})
test('Long narrow original: cover respects ratio',()=>{const f=fitRectangle(b(6000,1000),'exploration','cover');assert(f);assert(f.width/f.height<=5);assert(f.covers)})
test('Oversize cover refused',()=>assert.equal(fitRectangle(b(20000,15000),'exploration','cover'),null))
test('Nearest explicit and bounded',()=>{const f=fitRectangle(b(20000,15000),'exploration','nearest');assert(f);assert(!f.covers);assert(f.hectares<=5000)})
test('One hectare rectangle',()=>{const f=fitRectangle(b(91,91),'exploitation-single','cover');assert(f);assert.equal(f.hectares,1)})
test('Individual over area cap not silently converted to group',()=>assert.equal(fitRectangle(b(1300,1300),'exploitation-single','cover'),null))
test('Regular group uses largest valid equal cells',()=>{const f=fitRectangle(b(1920,980),'exploitation-group','cover');assert(f);assert.equal(f.count,20);assert.equal(f.cellWidth*f.columns,f.width);assert.equal(f.cellHeight*f.rows,f.height);assert.equal(f.cellWidth*f.cellHeight*f.count/10000,f.hectares)})
test('Group always has several claims',()=>{const f=fitRectangle(b(90,90),'exploitation-group','nearest');assert(f);assert(f.count>=2);assert(f.count<=1000)})
test('No extent outside conventional UTM bounds',()=>{const f=fitRectangle(b(1000,1000,100001,5500001),'exploration','cover');assert(!f||f.minEast>=100000)})
test('Degenerate and invalid boxes rejected',()=>{assert.throws(()=>fitRectangle(b(0,1000),'exploration','cover'));assert.throws(()=>fitRectangle(b(-1000,1000),'exploration','cover'));assert.throws(()=>boundsOf([{east:NaN,north:1},{east:2,north:3},{east:9,north:4}]))})
test('Rectangle corner order and names',()=>{const v=rectangle(b(1000,2000));assert.deepEqual(v.map(x=>x.name),['L1','L2','L3','L4']);assert.equal(v[0].north,5502000);assert.equal(v[2].east,501000)})
test('Input remains independent',()=>{const a=Object.freeze(b(1920,980));const before=JSON.stringify(a);fitRectangle(a,'exploration','cover');assert.equal(JSON.stringify(a),before)})
test('Deterministic results',()=>assert.deepEqual(fitRectangle(b(1236,2345),'exploitation-group','nearest'),fitRectangle(b(1236,2345),'exploitation-group','nearest')))
test('Multiple generated samples satisfy all initial constraints',()=>{
 for(const mode of ['exploration','exploitation-single','exploitation-group'])for(const policy of ['cover','nearest'])for(let i=1;i<=15;i++){
  const f=fitRectangle(b(i*137+53,i*219+17),''+mode,policy);if(!f)continue
  assert(initialDimensions(mode,f.width,f.height));assert(f.count<=1000)
  if(policy==='cover')assert(f.covers)
  if(mode==='exploitation-group'){assert(f.count>=2);assert(f.cellWidth*f.cellHeight/10000<=10);assert(f.cellWidth<=1000&&f.cellHeight<=1000);assert.equal(f.rows*f.columns,f.count);close(f.cellWidth*f.cellHeight*f.count/10000,f.hectares)}
 }
})
console.log('AMA CLAIM DIMENSIONS: '+n+'/'+n+' TESTS PASSED')
