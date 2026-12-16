import assert from 'node:assert/strict'
import {approvedAsset,composeRGB,outputGrid,pixelCenter,samplingPlan,textureUV,tileBounds,utmDefinition,validBounds} from '../app/tools/lib/terrain-engine/satellite-grid.ts'
const pass=x=>console.log('PASS:',x)
const b=[0,-.02,.02,0]
assert.ok(validBounds(b));assert.ok(!validBounds([0,-1,1,0]));assert.ok(!validBounds(['0',-.02,.02,0]));pass('Extent guard')
const extent=tileBounds([{lon:0.005,lat:-.005,dx:.01,dy:-.01,width:2,height:2}])
extent.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-10));pass('DEM pixel-edge bounds')
assert.deepEqual(textureUV(b,0,0),[0,1]);assert.deepEqual(textureUV(b,.02,-.02),[1,0]);pass('Texture north-up registration')
const center=pixelCenter(b,2,2,0,0);assert.ok(Math.abs(center[0]-.005)<1e-10);assert.ok(Math.abs(center[1]+.005)<1e-10);pass('Pixel centering')
const project=(x,y)=>[x*1000,y*1000]
const grid={ox:0,oy:0,dx:10,dy:-10,width:2,height:2}
const plan=samplingPlan(b,2,2,grid,project);assert.deepEqual(plan.window,[0,0,2,2]);pass('Projected source window')
const rgb=Uint8Array.from([255,0,0,0,255,0,0,0,255,255,255,0])
let out=composeRGB(plan,rgb)
assert.deepEqual([...out.data],[255,0,0,255,0,255,0,255,0,0,255,255,255,255,0,255]);assert.equal(out.coverage,1);pass('North/south RGB and orientation')
out=composeRGB(plan,Uint8Array.from([0,0,0,0,255,0,0,0,255,255,255,0]));assert.equal(out.coverage,.75);assert.equal(out.data[3],0);pass('NoData preserved')
const partial=samplingPlan(b,2,2,{...grid,width:1},project);out=composeRGB(partial,Uint8Array.from([255,0,0,0,0,255]));assert.equal(out.coverage,.5);assert.equal(out.data[7],0);pass('No extrapolation outside scene')
assert.ok(utmDefinition(32718).includes('+zone=18 +south'));assert.ok(!utmDefinition(4326));pass('UTM projection guard')
const outGrid=outputGrid([-72,-42,-71.85,-41.85]);assert.ok(outGrid.width<=768&&outGrid.height<=768);pass('Output resource cap')
assert.ok(approvedAsset('https://sentinel-cogs.s3.us-west-2.amazonaws.com/a/TCI.tif'));assert.ok(approvedAsset('s3://sentinel-cogs/a/TCI.tif'));assert.equal(approvedAsset('https://sentinel-cogs.s3.us-west-2.amazonaws.com.evil.example/a.tif'),null);assert.equal(approvedAsset('http://127.0.0.1/a.tif'),null);assert.equal(approvedAsset('https://sentinel-cogs.s3.us-west-2.amazonaws.com/a.tif?url=other'),null);pass('Asset allowlist')
assert.throws(()=>composeRGB(plan,[1,2,3]));pass('Truncated RGB rejected')
console.log('AMA SATELLITE GRID: 12/12 TESTS PASSED')
