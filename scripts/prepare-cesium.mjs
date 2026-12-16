import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const pkg=path.join(root,'node_modules','cesium')
const version=JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8')).version
if(version!=='1.148.1') throw new Error('Se requiere cesium@1.148.1 instalado localmente.')
const src=path.join(pkg,'Build','Cesium')
const dest=path.join(root,'public','ama-cesium-1.148.1')
const required=['Cesium.js','Assets','Workers','ThirdParty','Widgets','Widgets/widgets.css']
const marker=path.join(dest,'.ama-version')
if(fs.existsSync(dest)){
  if(fs.existsSync(marker)&&fs.readFileSync(marker,'utf8')===version&&required.every(v=>fs.existsSync(path.join(dest,v)))) {
    console.log('AMA CESIUM ASSETS READY');process.exit(0)
  }
  throw new Error('Directorio de recursos Cesium existente pero incompleto. Revise antes de sustituirlo: '+dest)
}
fs.mkdirSync(path.dirname(dest),{recursive:true})
const tmp=fs.mkdtempSync(path.join(path.dirname(dest),'.ama-cesium-build-'))
try{
  for(const v of ['Cesium.js','Assets','Workers','ThirdParty','Widgets'])fs.cpSync(path.join(src,v),path.join(tmp,v),{recursive:true})
  const legal=fs.readdirSync(pkg).filter(v=>/^license(?:\.|$)|^notice(?:\.|$)|^ThirdParty\.json$/i.test(v))
  if(!legal.some(v=>/^license/i.test(v)))throw new Error('No se encontro la licencia de Cesium.')
  for(const v of legal)fs.cpSync(path.join(pkg,v),path.join(tmp,v),{recursive:true})
  if(!required.every(v=>fs.existsSync(path.join(tmp,v))))throw new Error('Recursos Cesium incompletos.')
  fs.writeFileSync(path.join(tmp,'.ama-version'),version)
  fs.renameSync(tmp,dest)
  console.log('AMA CESIUM ASSETS READY')
}finally{if(fs.existsSync(tmp))fs.rmSync(tmp,{recursive:true,force:true})}
