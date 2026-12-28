import {paintLayer,type Layer} from '../../../geoscience/layers'
import {mountGeoscience} from '../../../geoscience/controls'
import { fetchSatellite } from './TerrainSatellite'
import type { SatelliteTexture } from './TerrainSatellite'
import { textureUV } from '../../lib/terrain-engine/satellite-grid'
import { buildMeshTiles, meshHeight } from './TerrainUltraMesh'
import type { GeoPoint, MeshTile, SurfaceTile } from './TerrainUltraMesh'

type Engine = typeof import('cesium') & { VERSION?: string }
type Widget = import('cesium').CesiumWidget
type PrimitiveCollection = import('cesium').PrimitiveCollection
const ASSETS = '/ama-cesium-1.148.1/'
let loading: Promise<Engine> | undefined

function loadEngine(): Promise<Engine> {
  const w = window as Window & { CESIUM_BASE_URL?: string; Cesium?: Engine }
  if (w.Cesium && w.Cesium.VERSION && !/^1\.148(?:\.1)?$/.test(w.Cesium.VERSION)) return Promise.reject(new Error('Version de Cesium incompatible.'))
  if (!loading) {
    loading = new Promise<Engine>((resolve, reject) => {
      w.CESIUM_BASE_URL = ASSETS
      const script = document.createElement('script')
      script.src = ASSETS + 'Cesium.js'
      script.async = true
      const css = document.createElement('link')
      css.rel = 'stylesheet'; css.href = ASSETS + 'Widgets/widgets.css'
      let done = false
      const fail = () => {
        if (done) return
        done = true; clearTimeout(timer); script.remove(); css.remove()
        reject(new Error('No se pudo cargar Cesium local. Reinicie npm run dev.'))
      }
      const timer = window.setTimeout(fail, 45000)
      let cssReady = false, jsReady = !!w.Cesium
      function finish() {
        if (done || !cssReady || !jsReady) return
        if (!w.Cesium || typeof w.Cesium.CesiumWidget !== 'function' || (w.Cesium.VERSION && !/^1\.148(?:\.1)?$/.test(w.Cesium.VERSION))) { fail(); return }
        done = true; clearTimeout(timer); resolve(w.Cesium)
      }
      css.onload = () => { cssReady = true; finish() }
      script.onload = () => { jsReady = true; finish() }
      css.onerror = script.onerror = fail
      document.head.append(css)
      if (!jsReady) document.head.append(script)
    }).catch(e => { loading = undefined; throw e })
  }
  return loading
}

type ReliefMode = 'relieve' | 'altura' | 'gris'
type Mode = ReliefMode | 'satellite'
const palettes: Record<ReliefMode, number[][]> = {
  relieve: [[39,77,69],[75,110,83],[149,135,89],[170,142,110],[235,226,207]],
  altura: [[26,72,128],[30,143,157],[91,164,105],[229,192,86],[198,79,53]],
  gris: [[66,76,84],[106,119,123],[153,165,166],[190,198,196],[239,240,232]]
}
function texture(t:MeshTile,mode:ReliefMode,low:number,high:number) {
  const canvas=document.createElement('canvas');canvas.width=t.width;canvas.height=t.height
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Textura no disponible.')
  const image=ctx.createImageData(t.width,t.height), colors=palettes[mode]
  for(let i=0;i<t.values.length;i++){
    const z=t.values[i];if(z===null||!Number.isFinite(z))continue
    const f=Math.max(0,Math.min(4,(z-low)/Math.max(high-low,0.001)*4))
    const k=Math.min(3,Math.floor(f))
    for(let c=0;c<3;c++)image.data[i*4+c]=Math.round(colors[k][c]+(colors[k+1][c]-colors[k][c])*(f-k))
    image.data[i*4+3]=255
  }
  ctx.putImageData(image,0,0);return canvas
}

export function mountTerrainUltra(host:HTMLElement, tiles:SurfaceTile[], perimeter:GeoPoint[],
  claims:GeoPoint[][], low:number, high:number):()=>void {
  let disposed=false, widget:Widget|undefined, objects:PrimitiveCollection|undefined
  let observer:ResizeObserver|undefined
  let satellite:SatelliteTexture|undefined, satelliteRequest:AbortController|undefined
  let science:Layer|null=null
  let consent=false, lastRelief:ReliefMode='relieve'
  const cancelSatellite=()=>{satelliteRequest?.abort();satelliteRequest=undefined}
  const events=new AbortController(), signal=events.signal
  const panel=document.createElement('section')
  panel.className='rounded-xl border border-zinc-700 bg-zinc-950 overflow-hidden text-zinc-100'
  host.append(panel)
  const top=document.createElement('div');top.className='flex flex-wrap items-center justify-between gap-3 p-4 border-b border-zinc-800';panel.append(top)
  const title=document.createElement('h3');title.className='font-bold text-xl text-amber-400';title.textContent='AMA Terrain Ultra · 3D';top.append(title)
  const subtitle=document.createElement('span');subtitle.className='text-xs text-zinc-400';subtitle.textContent='Copernicus GLO-30 / malla GPU';top.append(subtitle)
  const controls=document.createElement('div');controls.className='flex flex-wrap gap-2 items-center p-3 bg-zinc-900';panel.append(controls)
  const button=(label:string, action:()=>void)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label
    b.className='border border-zinc-600 rounded-md px-3 py-2 hover:bg-zinc-700 disabled:opacity-40'
    b.disabled=true;b.addEventListener('click',action,{signal});controls.append(b);return b
  }
  let heading=35,pitch=38,range=1,baseRange=1,ex=1,mode:Mode='relieve', showClaims=true,showLabels=true
  let updateCamera=()=>{}, rebuild=()=>{}, updateVisibility=()=>{}
  const reset=button('Vista inicial',()=>{heading=35;pitch=38;range=baseRange;updateCamera()})
  const aerial=button('Vista cenital',()=>{heading=0;pitch=89;range=baseRange;updateCamera()})
  const left=button('Girar izq.',()=>{heading-=25;updateCamera()})
  const right=button('Girar der.',()=>{heading+=25;updateCamera()})
  const plus=button('Acercar +',()=>{range=Math.max(baseRange*.08,range*.8);updateCamera()})
  const minus=button('Alejar −',()=>{range=Math.min(baseRange*8,range*1.25);updateCamera()})
  const full=button('Pantalla completa',()=>{if(document.fullscreenElement===panel){void document.exitFullscreen().catch(()=>{})}else{void panel.requestFullscreen().catch(()=>{status.textContent='Pantalla completa no disponible en este navegador.'})}})
  const select=(name:string,options:[string,string][],change:(v:string)=>void)=>{
    const l=document.createElement('label');l.className='flex items-center gap-2 text-sm';l.textContent=name
    const s=document.createElement('select');s.className='rounded bg-zinc-950 border border-zinc-600 px-2 py-2';s.disabled=true
    for(const [value,label] of options){const o=document.createElement('option');o.value=value;o.textContent=label;s.append(o)}
    s.addEventListener('change',()=>change(s.value),{signal});l.append(s);controls.append(l);return s
  }
  const modes=select('Estilo',[['relieve','Relieve natural'],['satellite','Satélite · Sentinel-2'],['altura','Altitud'],['gris','Monocromo']],v=>{
    if(v==='satellite'&&science){modes.value=mode;satelliteStatus.textContent='Quite la capa geológica para activar Sentinel-2.';return}
    if(v!=='satellite'){
      cancelSatellite();lastRelief=v as ReliefMode;mode=lastRelief;satelliteStatus.textContent='';rebuild();return
    }
    if(satellite){mode='satellite';satelliteStatus.textContent='';rebuild();return}
    if(!consent){
      consent=window.confirm('Se consultará la extensión geográfica del entorno en el catálogo público Sentinel-2. No se enviarán nombres ni vértices del proyecto. ¿Continuar?')
      if(!consent){modes.value=mode;return}
    }
    cancelSatellite()
    const request=new AbortController();satelliteRequest=request
    satelliteStatus.textContent='Buscando una imagen Sentinel-2 del entorno… El relieve permanece disponible.'
    void fetchSatellite(tiles,request.signal).then(image=>{
      if(disposed||signal.aborted||request.signal.aborted||satelliteRequest!==request)return
      satellite=image;mode='satellite';modes.value=mode;satelliteStatus.textContent='';rebuild()
    }).catch(error=>{
      if(disposed||signal.aborted||request.signal.aborted||satelliteRequest!==request)return
      mode=lastRelief;modes.value=mode
      satelliteStatus.textContent=error instanceof Error?error.message:'Imagen satelital no disponible.'
    }).finally(()=>{if(satelliteRequest===request)satelliteRequest=undefined})
  })
  const exaggeration=select('Exageración vertical',[['1','1×'],['1.5','1,5×'],['2','2×'],['3','3×'],['5','5×']],v=>{ex=Number(v);rebuild()})
  const check=(name:string,change:(v:boolean)=>void)=>{
    const l=document.createElement('label');l.className='flex items-center gap-2 text-sm px-1'
    const c=document.createElement('input');c.type='checkbox';c.checked=true;c.disabled=true
    c.addEventListener('change',()=>change(c.checked),{signal});l.append(c,document.createTextNode(name));controls.append(l);return c
  }
  const labels=check('Vértices',v=>{showLabels=v;updateVisibility()})
  const claimInput=check('Pertenencias',v=>{showClaims=v;updateVisibility()})
  const area=document.createElement('div');area.className='relative';panel.append(area)
  const viewport=document.createElement('div');viewport.style.cssText='height:clamp(420px,65vh,760px);position:relative;overflow:hidden;touch-action:none;';viewport.tabIndex=0;viewport.setAttribute('aria-label','Relieve 3D. Arrastre para rotar y use la rueda para acercar.');area.append(viewport)
  const compass=document.createElement('div');compass.className='absolute top-3 right-3 rounded-md border border-zinc-600 bg-zinc-950/90 px-3 py-2 text-sm font-mono pointer-events-none';area.append(compass)
  const legend=document.createElement('div');legend.className='absolute left-3 bottom-10 rounded-lg bg-zinc-950/90 border border-zinc-700 p-3 text-xs pointer-events-none';area.append(legend)
  const status=document.createElement('p');status.className='px-4 pt-3 text-sm text-amber-300';status.setAttribute('role','status');status.textContent='Preparando motor 3D local…';panel.append(status)
  const satelliteStatus=document.createElement('p');satelliteStatus.className='px-4 text-sm text-amber-300';satelliteStatus.setAttribute('role','status');panel.append(satelliteStatus)
  const note=document.createElement('p');note.className='px-4 pb-4 pt-2 text-xs text-zinc-400';note.textContent='Arrastre para rotar e inclinar; rueda o botones para acercar. DSM de resolución nominal 30 m; altura relativa para visualización, perímetro y rótulos aproximados. No sustituye una mensura ni modifica coordenadas, datum o cálculos. Las discontinuidades entre bloques y zonas sin datos se conservan.';panel.append(note)
  let profileSample:(lon:number,lat:number)=>number|null=()=>null
  mountGeoscience(panel,layer=>{science=layer;if(layer){cancelSatellite();mode=lastRelief;modes.value=mode;satelliteStatus.textContent='Capa local sobre relieve. Quite la capa para volver a Sentinel-2.'}else satelliteStatus.textContent='';rebuild()},signal,(lon,lat)=>profileSample(lon,lat))
  const fail=(e:unknown)=>{
    if(disposed||signal.aborted)return
    observer?.disconnect();cancelSatellite()
    if(widget&&!widget.isDestroyed())widget.destroy()
    widget=undefined;objects=undefined
    status.textContent='Visor Ultra no disponible: '+(e instanceof Error?e.message:'error gráfico')+'. Cierre esta vista y utilice el visor 3D anterior.'
    for(const el of [reset,aerial,left,right,plus,minus,full,modes,exaggeration,labels,claimInput])el.disabled=true
    events.abort()
  }
  void (async()=>{
    try{
      const C=await loadEngine()
      if(disposed)return
      const mesh=buildMeshTiles(tiles)
      profileSample=(lon,lat)=>meshHeight(mesh,lon,lat)
      if(!mesh.length)throw new Error('No hay triángulos válidos.')
      const triCount=mesh.reduce((n,t)=>n+t.indices.length/3,0)
      const lon0=(Math.min(...tiles.map(t=>t.lon))+Math.max(...tiles.map(t=>t.lon+(t.width-1)*t.dx)))/2
      const lat0=(Math.max(...tiles.map(t=>t.lat))+Math.min(...tiles.map(t=>t.lat+(t.height-1)*t.dy)))/2
      const center=C.Cartesian3.fromDegrees(lon0,lat0,0)
      const frame=C.Transforms.eastNorthUpToFixedFrame(center)
      const light=C.Matrix4.multiplyByPointAsVector(frame,new C.Cartesian3(.5,.8,-1.2),new C.Cartesian3())
      widget=new C.CesiumWidget(viewport,{
        globe:false,baseLayer:false,skyBox:false,skyAtmosphere:false,scene3DOnly:true,
        requestRenderMode:true,maximumRenderTimeChange:Infinity,showRenderLoopErrors:false,
        targetFrameRate:45
      })
      const w=widget,scene=w.scene
      scene.backgroundColor=C.Color.fromCssColorString('#171e26')
      scene.light=new C.DirectionalLight({direction:C.Cartesian3.normalize(light,light),intensity:2.0})
      scene.screenSpaceCameraController.enableInputs=false
      // Relative visual Z. No ellipsoidal-height or geoid conversion is implied.
      const pos=(lng:number,lat:number,z:number,lift=0)=>C.Cartesian3.fromDegrees(lng,lat,(z-low)*ex+lift)
      let target=center
      updateCamera=()=>{
        if(disposed||w.isDestroyed())return
        heading=(heading%360+360)%360
        pitch=Math.max(10,Math.min(89,pitch))
        scene.camera.lookAt(target,new C.HeadingPitchRange(C.Math.toRadians(heading),C.Math.toRadians(-pitch),range))
        compass.textContent='N · '+Math.round(heading)+'° / '+Math.round(pitch)+'°'
        scene.requestRender()
      }
      let claimsLayer:import('cesium').PolylineCollection|undefined
      let labelLayer:import('cesium').LabelCollection|undefined
      let dots:import('cesium').PointPrimitiveCollection|undefined
      updateVisibility=()=>{
        if(claimsLayer)claimsLayer.show=showClaims
        if(labelLayer)labelLayer.show=showLabels
        if(dots)dots.show=showLabels
        scene.requestRender()
      }
      function renderMesh(initial:boolean) {
        if(disposed||w.isDestroyed())return
        const sat=mode==='satellite'&&!science?satellite:undefined
        const reliefMode:ReliefMode=mode==='satellite'?'relieve':mode
        scene.light=new C.DirectionalLight({direction:C.Cartesian3.normalize(light,light),intensity:sat?1.15:2.0})
        if(objects){scene.primitives.remove(objects);objects=undefined}
        const group=new C.PrimitiveCollection();scene.primitives.add(group);objects=group
        const bounds:import('cesium').BoundingSphere[]=[]
        for(const t of mesh){
          const nw=t.xs.length,nh=t.ys.length
          const positions=new Float64Array(nw*nh*3),uv=new Float32Array(nw*nh*2)
          for(let j=0;j<nh;j++)for(let i=0;i<nw;i++){
            const k=j*nw+i
            const point=pos(t.lon+t.xs[i]*t.dx,t.lat+t.ys[j]*t.dy,t.heights[k]??low)
            positions.set([point.x,point.y,point.z],k*3)
            uv.set(sat?textureUV(sat.bounds,t.lon+t.xs[i]*t.dx,t.lat+t.ys[j]*t.dy):[(t.xs[i]+.5)/t.width,1-(t.ys[j]+.5)/t.height],k*2)
          }
          const sphere=C.BoundingSphere.fromVertices(Array.from(positions));bounds.push(sphere)
          const attrs=new C.GeometryAttributes()
          attrs.position=new C.GeometryAttribute({componentDatatype:C.ComponentDatatype.DOUBLE,componentsPerAttribute:3,values:positions})
          attrs.st=new C.GeometryAttribute({componentDatatype:C.ComponentDatatype.FLOAT,componentsPerAttribute:2,values:uv})
          const geometry=C.GeometryPipeline.computeNormal(new C.Geometry({
            attributes:attrs,indices:t.indices,primitiveType:C.PrimitiveType.TRIANGLES,boundingSphere:sphere
          }))
          const surface=sat?sat.canvas:texture(t,reliefMode,low,high)
          if(science)paintLayer(surface,t,science)
          group.add(new C.Primitive({
            geometryInstances:new C.GeometryInstance({geometry}),
            appearance:new C.MaterialAppearance({
              material:C.Material.fromType('Image',{image:surface}),
              materialSupport:C.MaterialAppearance.MaterialSupport.TEXTURED,translucent:false,closed:false,faceForward:true
            }),asynchronous:false,allowPicking:false
          }))
        }
        const b=C.BoundingSphere.fromBoundingSpheres(bounds)
        target=C.Cartesian3.clone(b.center)
        const prev=baseRange;baseRange=Math.max(80,b.radius*3.1)
        range=initial?baseRange:Math.max(baseRange*.08,Math.min(baseRange*8,range*baseRange/prev))
        const lineLayer=new C.PolylineCollection();group.add(lineLayer)
        const claimLines=new C.PolylineCollection();group.add(claimLines);claimsLayer=claimLines
        const vertexLabels=new C.LabelCollection({scene});group.add(vertexLabels);labelLayer=vertexLabels
        const vertexDots=new C.PointPrimitiveCollection();group.add(vertexDots);dots=vertexDots
        const gold=C.Color.fromCssColorString('#ffd44e'),cyan=C.Color.fromCssColorString('#59d7df')
        const lift=Math.max(1,b.radius*.0015)
        function drawRing(ring:GeoPoint[],layer:import('cesium').PolylineCollection,color:import('cesium').Color,width:number){
          const positions:import('cesium').Cartesian3[]=[]
          const flush=()=>{if(positions.length>1)layer.add({positions:positions.slice(),width,material:C.Material.fromType('Color',{color})});positions.length=0}
          for(let i=0;i<ring.length;i++){
            const a=ring[i],b=ring[(i+1)%ring.length]
            const meters=C.Cartesian3.distance(C.Cartesian3.fromDegrees(a.lng,a.lat),C.Cartesian3.fromDegrees(b.lng,b.lat))
            const n=Math.max(1,Math.min(1800,Math.ceil(meters/10)))
            for(let j=0;j<=n;j++){
              const lng=a.lng+(b.lng-a.lng)*j/n,lat=a.lat+(b.lat-a.lat)*j/n,z=meshHeight(mesh,lng,lat)
              if(z===null){flush();continue}
              positions.push(pos(lng,lat,z,lift))
            }
          }flush()
        }
        drawRing(perimeter,lineLayer,gold,3)
        for(const ring of claims)drawRing(ring,claimLines,cyan,1.5)
        for(const p of perimeter){
          const z=meshHeight(mesh,p.lng,p.lat);if(z===null)continue
          const position=pos(p.lng,p.lat,z,lift*2)
          vertexDots.add({position,pixelSize:8,color:gold,outlineColor:C.Color.BLACK,outlineWidth:1})
          vertexLabels.add({position,text:p.name,font:'bold 13px sans-serif',fillColor:gold,outlineColor:C.Color.BLACK,outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(9,-12),showBackground:true,backgroundColor:new C.Color(.06,.09,.12,.82)})
        }
        legend.replaceChildren()
        if(sat){
          const heading=document.createElement('div');heading.className='font-bold text-zinc-100';heading.textContent='Sentinel-2 · '+sat.date.slice(0,10)
          const details=document.createElement('div');details.className='mt-1 text-zinc-300';details.textContent='RGB nominal 10 m · textura '+Math.max(10,sat.displayMeters).toFixed(0)+' m aprox.'
          const clouds=document.createElement('div');clouds.textContent='Nubosidad de escena: '+(sat.cloud===null?'no informada':sat.cloud.toFixed(1)+'%')+' · cobertura RGB '+(sat.coverage*100).toFixed(1)+'%'
          const credit=document.createElement('div');credit.className='max-w-xs mt-2 text-zinc-300';credit.textContent=sat.attribution
          legend.append(heading,details,clouds,credit)
          if(sat.coverage<1){
            const noData=document.createElement('div');noData.className='mt-1 text-zinc-300';noData.textContent='Gris: sin dato RGB';legend.append(noData)
          }
        }else{
          const gradient=document.createElement('div');gradient.style.cssText='width:144px;height:9px;border-radius:3px;background:linear-gradient(to right,'+palettes[reliefMode].map(rgb=>'rgb('+rgb.join(',')+')').join(',')+')'
          const values=document.createElement('div');values.className='flex justify-between gap-4 mt-1';values.textContent=low.toFixed(0)+' m — '+high.toFixed(0)+' m'
          legend.append(gradient,values)
        }
        const key=document.createElement('div');key.className='mt-2 text-amber-300';key.textContent='— Perímetro del proyecto'
        legend.append(key)
        if(science){const info=document.createElement('div');info.className='max-w-xs mt-1';info.textContent='Capa '+science.kind+' · '+science.source+' (sobre relieve; sin Sentinel simultáneo)';legend.append(info)}
        updateVisibility();updateCamera()
        status.textContent=triCount.toLocaleString('es-CL')+' triángulos · '+ex.toFixed(1)+'× vertical · '+mesh.length+' bloques con malla'+(sat?' · Escena '+sat.sceneId:'')
      }
      rebuild=()=>{try{renderMesh(false)}catch(e){fail(e)}}
      renderMesh(true)
      scene.renderError.addEventListener((_scene: unknown,error: unknown)=>queueMicrotask(()=>fail(error)))
      observer=new ResizeObserver(()=>{if(!disposed&&!w.isDestroyed()){w.resize();scene.requestRender()}})
      observer.observe(viewport)
      document.addEventListener('fullscreenchange',()=>{
        viewport.style.height=document.fullscreenElement===panel?'calc(100dvh - 210px)':'clamp(420px,65vh,760px)'
        full.textContent=document.fullscreenElement===panel?'Salir pantalla completa':'Pantalla completa'
      },{signal})
      let pointer:number|undefined,lastX=0,lastY=0
      viewport.addEventListener('pointerdown',e=>{
        if(e.button!==0||pointer!==undefined)return
        pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY
        viewport.setPointerCapture(e.pointerId)
      },{signal})
      viewport.addEventListener('pointermove',e=>{
        if(pointer!==e.pointerId)return
        heading-=(e.clientX-lastX)*.35;pitch+=(e.clientY-lastY)*.25
        lastX=e.clientX;lastY=e.clientY;updateCamera()
      },{signal})
      const release=(e:PointerEvent)=>{if(pointer===e.pointerId)pointer=undefined}
      for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)viewport.addEventListener(event,release,{signal})
      viewport.addEventListener('wheel',e=>{e.preventDefault();range=Math.max(baseRange*.08,Math.min(baseRange*8,range*Math.exp(e.deltaY*.001)));updateCamera()},{signal,passive:false})
      viewport.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return
        e.preventDefault()
        if(e.key==='ArrowLeft')heading-=8
        if(e.key==='ArrowRight')heading+=8
        if(e.key==='ArrowUp')pitch+=5
        if(e.key==='ArrowDown')pitch-=5
        if(e.key==='+')range=Math.max(baseRange*.08,range*.9)
        if(e.key==='-')range=Math.min(baseRange*8,range*1.1)
        updateCamera()
      },{signal})
      for(const el of [reset,aerial,left,right,plus,minus,modes,exaggeration,labels,claimInput])el.disabled=false
      full.disabled=!panel.requestFullscreen
    }catch(e){fail(e)}
  })()
  return()=>{
    disposed=true;cancelSatellite();events.abort();observer?.disconnect()
    if(document.fullscreenElement===panel)void document.exitFullscreen().catch(()=>{})
    if(widget&&!widget.isDestroyed())widget.destroy()
    panel.remove()
  }
}
