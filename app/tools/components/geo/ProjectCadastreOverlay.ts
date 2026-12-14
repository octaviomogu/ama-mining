import type * as Leaflet from 'leaflet'
import type { FeatureCollection, Geometry } from 'geojson'

export function installCadastreOverlay(L: typeof Leaflet, map: Leaflet.Map) {
  let request: AbortController | undefined
  let overlay: Leaflet.GeoJSON | undefined
  let disposed = false
  const pane = map.createPane('amaCadastre')
  pane.style.zIndex = '390'
  const panel = L.DomUtil.create('div', 'leaflet-bar')
  panel.style.cssText = 'background:white;color:#222;padding:10px;width:230px;max-width:65vw;font:12px Arial;'
  L.DomEvent.disableClickPropagation(panel)
  L.DomEvent.disableScrollPropagation(panel)
  const title = document.createElement('strong')
  title.textContent = 'Catastro SERNAGEOMIN'
  panel.append(title)
  const status = document.createElement('div')
  status.setAttribute('role','status')
  status.style.cssText = 'margin:8px 0;overflow-wrap:anywhere;'
  status.textContent = 'Consulta voluntaria del área visible.'
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Consultar área visible'
  button.style.cssText = 'display:block;width:100%;padding:8px;background:#d4a017;color:black;font-weight:bold;'
  panel.append(button,status)
  const checkbox = (label: string, checked: boolean) => {
    const row = document.createElement('label')
    row.style.display = 'block'
    const input = document.createElement('input')
    input.type = 'checkbox'; input.checked = checked
    row.append(input,document.createTextNode(' '+label)); panel.append(row)
    return input
  }
  const exploration = checkbox('Exploración',true)
  const exploitation = checkbox('Explotación',true)
  const constituted = checkbox('Constituidas',true)
  const pending = checkbox('En trámite',true)
  const removed = checkbox('Eliminadas',false)
  const visible = checkbox('Mostrar catastro',true)
  const opacity = document.createElement('input')
  opacity.type='range'; opacity.min='10'; opacity.max='100'; opacity.value='80'
  opacity.setAttribute('aria-label','Opacidad del catastro')
  opacity.style.width='100%'
  panel.append(document.createTextNode('Opacidad'),opacity)
  const note = document.createElement('div')
  note.textContent='Azul: exploración · Verde: explotación · Gris: eliminada · Discontinua: en trámite. Referencial; no acredita disponibilidad jurídica.'
  panel.append(note)
  function clear() { request?.abort(); overlay?.remove(); overlay=undefined; button.disabled=false }
  for(const input of [exploration,exploitation,constituted,pending,removed]) input.onchange=()=>{clear();status.textContent='Filtros modificados. Consulte nuevamente.'}
  visible.onchange=()=>{if(overlay){if(visible.checked)overlay.addTo(map);else overlay.remove()}}
  opacity.oninput=()=>overlay?.setStyle({opacity:Number(opacity.value)/100,fillOpacity:Number(opacity.value)/400})
  button.onclick=async()=>{
    clear()
    const types=[exploration.checked?'EXPLORACION':'',exploitation.checked?'EXPLOTACION':''].filter(Boolean)
    const states=[constituted.checked?'CONSTITUIDA':'',pending.checked?'EN TRAMITE':'',removed.checked?'ELIMINADA':''].filter(Boolean)
    if(!types.length||!states.length){status.textContent='Seleccione tipo y situación.';return}
    const b=map.getBounds()
    if(b.getEast()-b.getWest()>1||b.getNorth()-b.getSouth()>1){status.textContent='Acerque el mapa (máximo 1 grado por lado).';return}
    if(!window.confirm('Se enviarán los límites del área visible al servicio catastral. No se enviará el archivo del proyecto. ¿Continuar?'))return
    const c=new AbortController();request=c;button.disabled=true;status.textContent='Consultando...'
    try {
      const params=new URLSearchParams({types:types.join(','),states:states.join(','),bbox:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()].join(',')})
      const r=await fetch('/api/ama/geo?'+params,{signal:c.signal,cache:'no-store'})
      const d=await r.json()
      if(disposed||c.signal.aborted)return
      if(!r.ok)throw new Error(d.error||'Consulta fallida')
      const collection=d.collection as FeatureCollection<Geometry>
      if(collection?.type!=='FeatureCollection'||!Array.isArray(collection.features)||collection.features.length>100||collection.features.some(f=>!f.geometry||!['Polygon','MultiPolygon'].includes(f.geometry.type)))throw new Error('Respuesta catastral incompatible')
      overlay=L.geoJSON(collection,{pane:'amaCadastre',style:f=>({pane:'amaCadastre',color:f?.properties?.SITUACION_CONCESION==='ELIMINADA'?'#94a3b8':f?.properties?.TIPO_CONCESION==='EXPLORACION'?'#38bdf8':'#22c55e',weight:2,dashArray:f?.properties?.SITUACION_CONCESION==='EN TRAMITE'?'6 4':undefined,opacity:Number(opacity.value)/100,fillOpacity:Number(opacity.value)/400,bubblingMouseEvents:false}),onEachFeature:(f,l)=>{
        const root=document.createElement('div')
        for(const k of ['NOMBRE','NUMERO_ROL','DV_ROL','TIPO_CONCESION','SITUACION_CONCESION','HECTAREAS','COMUNA','TITULAR_NOMBRE','DATUM','HUSO','FECHA_ACTUALIZACION']){const row=document.createElement('div');row.textContent=k+': '+String(f.properties?.[k]??'Sin dato');root.append(row)}
        l.bindPopup(root)
      }})
      if(visible.checked)overlay.addTo(map)
      status.textContent=collection.features.length+' registros del área consultada. '+(d.limited||collection.features.length>=100||d.collection?.properties?.exceededTransferLimit?'Posiblemente incompleto. ':'')+new Date(d.queriedAt).toLocaleString('es-CL')
    }catch(e){if(!disposed&&!c.signal.aborted){overlay?.remove();overlay=undefined;status.textContent=e instanceof Error?e.message:'Error de consulta'}}
    finally{if(!disposed&&!c.signal.aborted)button.disabled=false}
  }
  const Control=L.Control.extend({onAdd:()=>panel})
  const control=new Control({position:'bottomright'}).addTo(map)
  const moved=()=>{if(overlay)status.textContent='Área modificada. Consulte nuevamente para actualizar.';if(request&&!overlay){clear();status.textContent='Área modificada. Consulte nuevamente.'}}
  map.on('moveend',moved)
  return ()=>{disposed=true;clear();map.off('moveend',moved);control.remove()}
}
