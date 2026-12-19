import assert from 'node:assert/strict'
import { DEFAULT_THEME, THEME_STORAGE_KEY, PALETTES, normalizeTheme, themeVariables } from '../app/ama/experience/theme.ts'
const tests=[]
const test=(name,fn)=>tests.push([name,fn])
function luminance(hex){
 const parts=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
 const rgb=parts.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
}
function contrast(a,b){
 const x=luminance(a),y=luminance(b)
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
test('Default AMA Dark',()=>assert.equal(DEFAULT_THEME,'dark'))
test('Recognized AMA Light',()=>assert.equal(normalizeTheme('light'),'light'))
test('Invalid preferences safely default',()=>{for(const v of ['',null,{},'system','<script>'])assert.equal(normalizeTheme(v),'dark')})
test('Stable storage key',()=>assert.equal(THEME_STORAGE_KEY,'ama-experience-theme-v1'))
test('Both modes expose identical color roles',()=>assert.deepEqual(Object.keys(PALETTES.dark),Object.keys(PALETTES.light)))
test('Theme styles contain validated hex colors',()=>{for(const t of ['dark','light'])for(const [k,v] of Object.entries(themeVariables(t))){assert.match(k,/^--ama-[a-z-]+$/);assert.match(v,/^#[0-9A-F]{6}$/)}})
for(const mode of ['dark','light']){
 const p=PALETTES[mode]
 test(mode+' primary text contrast',()=>{for(const bg of [p.bg,p.surface,p.raised,p.field])assert.ok(contrast(p.text,bg)>=4.5)})
 test(mode+' secondary text contrast',()=>{for(const bg of [p.bg,p.surface,p.raised,p.field])assert.ok(contrast(p.muted,bg)>=4.5)})
 test(mode+' action contrast',()=>assert.ok(contrast(p['on-action'],p.action)>=4.5))
 test(mode+' accent contrast',()=>{for(const bg of [p.bg,p.surface,p.raised])assert.ok(contrast(p.accent,bg)>=4.5)})
 test(mode+' status colors contrast',()=>{for(const fg of [p.danger,p.success,p.warning,p.info])assert.ok(contrast(fg,p.surface)>=4.5)})
}
for(const [n,fn] of tests){fn();console.log('PASS:',n)}
console.log('AMA THEME: '+tests.length+'/'+tests.length+' TESTS PASSED')
