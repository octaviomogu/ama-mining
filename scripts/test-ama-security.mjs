import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { assertSpreadsheetFile, assertSpreadsheetWorkbook, SPREADSHEET_READ_ROWS, SPREADSHEET_MAX_BYTES } from '../app/tools/lib/smart-import/spreadsheet-limits.ts'
import { buildQuery, parsePage } from '../app/tools/lib/geo-engine/ultra.ts'

let passed=0
function test(name,fn){fn();passed++;console.log('PASS: '+name)}
const book=(...refs)=>({SheetNames:refs.map((_,i)=>'S'+i),Sheets:Object.fromEntries(refs.map((r,i)=>['S'+i,typeof r==='string'?{'!ref':r}:r]))})
test('Valid spreadsheet',()=>assert.doesNotThrow(()=>assertSpreadsheetWorkbook(book('A1:C6','A1:B2'))))
test('Empty worksheet allowed',()=>assert.doesNotThrow(()=>assertSpreadsheetWorkbook(book({}))))
test('Input byte and extension boundaries',()=>{assert.doesNotThrow(()=>assertSpreadsheetFile({name:'test.XLSX',size:SPREADSHEET_MAX_BYTES}));for(const [name,size] of [['x.xlsx',SPREADSHEET_MAX_BYTES+1],['x.csv',0],['x.xls',NaN],['x.pdf',1]])assert.throws(()=>assertSpreadsheetFile({name,size}))})
test('Range and row overflow rejected',()=>{for(const ref of ['A1:A10001','A9000:A10001','A1:ZZ1','A1:XFD1048576','A0:B1','B2:A1','bad'])assert.throws(()=>assertSpreadsheetWorkbook(book(ref)))})
test('Original range checked before truncated conversion',()=>assert.throws(()=>assertSpreadsheetWorkbook(book({'!ref':'A1:B1000','!fullref':'A1:B10001'}))))
test('Too many sheets rejected',()=>assert.throws(()=>assertSpreadsheetWorkbook(book(...Array(21).fill('A1')))))
test('Aggregate cells capped',()=>assert.throws(()=>assertSpreadsheetWorkbook(book(...Array(6).fill('A1:J10000')))))
test('Nonexistent sheet rejected',()=>assert.throws(()=>assertSpreadsheetWorkbook({SheetNames:['x'],Sheets:{}})))
const spec=buildQuery(new URLSearchParams({mode:'search',commune:'VALDIVIA',types:'EXPLOTACION',states:'CONSTITUIDA'}))
test('Geo extra attributes not returned',()=>{const data=parsePage(spec,{features:[{attributes:{OBJECTID:1,NOMBRE:'TEST',COMUNA:'VALDIVIA',RUT:'SYNTHETIC',PRIVATE_FIELD:'test',TITULAR_NOMBRE:null,HECTAREAS:{value:1}}}]});assert.deepEqual(data.rows,[{OBJECTID:1,NOMBRE:'TEST',COMUNA:'VALDIVIA',TITULAR_NOMBRE:null}])})
test('Geo invalid ID rejected',()=>assert.throws(()=>parsePage(spec,{features:[{attributes:{OBJECTID:0}}]})))
const patentes=readFileSync(new URL('../app/tools/patentes/page.tsx',import.meta.url),'utf8')
const importer=readFileSync(new URL('../app/tools/lib/smart-import/index.ts',import.meta.url),'utf8')
test('No automatic legacy portfolio reads or writes',()=>{assert(!/localStorage\.(getItem|setItem)\(/.test(patentes));assert(patentes.includes("localStorage.removeItem('ama-mining-patentes-v2')"));assert(patentes.includes('confirm('))})
test('Both spreadsheet consumers use limits',()=>{for(const s of [patentes,importer])for(const name of ['assertSpreadsheetFile(','assertSpreadsheetWorkbook(','sheetRows:'])assert(s.includes(name))})

if(!process.argv.includes('--pure-only')){
  const require=createRequire(import.meta.url)
  const XLSX=require('xlsx')
  const lock=JSON.parse(readFileSync(new URL('../package-lock.json',import.meta.url),'utf8'))
  test('Patched SheetJS installed and locked to official artifact',()=>{
    assert.equal(XLSX.version,'0.20.3')
    const entry=lock.packages['node_modules/xlsx']
    assert.equal(entry.version,'0.20.3')
    assert.equal(entry.resolved,'https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz')
    assert.match(entry.integrity,/^sha(512|384|256)-/)
    for(const [path,pkg] of Object.entries(lock.packages))if(/(^|\/)node_modules\/xlsx$/.test(path))assert.equal(pkg.version,'0.20.3')
  })
  test('Excel write/read round trip',()=>{
    const wb=XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Nombre','Hectareas'],['PRUEBA',100]]),'Test')
    const data=XLSX.write(wb,{bookType:'xlsx',type:'buffer'})
    const loaded=XLSX.read(data,{type:'buffer',sheetRows:SPREADSHEET_READ_ROWS})
    assertSpreadsheetWorkbook(loaded)
    assert.deepEqual(XLSX.utils.sheet_to_json(loaded.Sheets.Test,{header:1}),[['Nombre','Hectareas'],['PRUEBA',100]])
  })
  test('CSV read and excessive rows rejected',()=>{
    const small=XLSX.read('Nombre,Hectareas\nPRUEBA,100',{type:'string',sheetRows:SPREADSHEET_READ_ROWS})
    assertSpreadsheetWorkbook(small)
    const large=XLSX.read('Nombre\n'+'TEST\n'.repeat(10001),{type:'string',sheetRows:SPREADSHEET_READ_ROWS})
    assert.throws(()=>assertSpreadsheetWorkbook(large))
  })
}
console.log('AMA SECURITY: '+passed+'/'+passed+' TESTS PASSED'+(process.argv.includes('--pure-only')?' (pure only)':''))
