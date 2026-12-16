export type SurfaceTile = {
  name: string; width: number; height: number
  lon: number; lat: number; dx: number; dy: number
  values: (number | null)[]
}
export type GeoPoint = { lng: number; lat: number; name: string }
export type MeshTile = SurfaceTile & { xs: number[]; ys: number[]; heights: (number | null)[]; indices: Uint32Array }

const valid = (z: number | null | undefined): z is number => typeof z === 'number' && Number.isFinite(z)

function axis(size: number, step: number) {
  const out: number[] = []
  for (let i = 0; i < size - 1; i += step) out.push(i)
  out.push(size - 1)
  return out
}

export function buildMeshTiles(tiles: SurfaceTile[], budget = 160000): MeshTile[] {
  if (!tiles.length || tiles.some(t => !Number.isInteger(t.width) || !Number.isInteger(t.height) ||
    t.width < 1 || t.height < 1 || t.values.length !== t.width * t.height ||
    ![t.lon,t.lat,t.dx,t.dy].every(Number.isFinite) || t.dx <= 0 || t.dy >= 0)) {
    throw new Error('Raster DEM incompatible.')
  }
  let step = Math.max(1, Math.ceil(Math.sqrt(tiles.reduce((n,t) => n + t.values.length,0) / budget)))
  if (tiles.length * 4 > budget) throw new Error('Demasiados bloques DEM.')
  while (tiles.reduce((n,t) => n + axis(t.width,step).length * axis(t.height,step).length,0) > budget) step++
  return tiles.filter(t => t.width > 1 && t.height > 1).map(t => {
    const xs = axis(t.width,step), ys = axis(t.height,step), w = xs.length
    const heights = ys.flatMap(y => xs.map(x => valid(t.values[y*t.width+x]) ? t.values[y*t.width+x] : null))
    const indices: number[] = []
    for (let j=0;j<ys.length-1;j++) for(let i=0;i<w-1;i++) {
      // Do not bridge missing source samples when reducing resolution.
      let complete = true
      for(let y=ys[j]; y<=ys[j+1] && complete; y++) for(let x=xs[i];x<=xs[i+1];x++) {
        if(!valid(t.values[y*t.width+x])) { complete=false; break }
      }
      if(!complete) continue
      const a=j*w+i,b=a+1,c=a+w+1,d=a+w
      // Rows go south: a,d,c and a,c,b have outward (upward) winding.
      indices.push(a,d,c,a,c,b)
    }
    return {...t,xs,ys,heights,indices:Uint32Array.from(indices)}
  }).filter(t=>t.indices.length>0)
}

function bracket(a:number[],v:number) {
  if(v<a[0]-1e-7 || v>a[a.length-1]+1e-7) return -1
  let lo=0,hi=a.length-1
  while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=v)lo=m;else hi=m}
  return lo
}

// Piecewise linear sample of the SAME triangles used for the GPU view.
export function meshHeight(tiles:MeshTile[],lng:number,lat:number):number|null {
  for(const t of tiles){
    const x=(lng-t.lon)/t.dx,y=(lat-t.lat)/t.dy
    const i=bracket(t.xs,x),j=bracket(t.ys,y)
    if(i<0||j<0)continue
    const a=j*t.xs.length+i,b=a+1,d=a+t.xs.length,c=d+1
    const za=t.heights[a],zb=t.heights[b],zc=t.heights[c],zd=t.heights[d]
    if(!valid(za)||!valid(zb)||!valid(zc)||!valid(zd))continue
    let complete=true
    for(let yy=t.ys[j];yy<=t.ys[j+1]&&complete;yy++)for(let xx=t.xs[i];xx<=t.xs[i+1];xx++){
      if(!valid(t.values[yy*t.width+xx])){complete=false;break}
    }
    if(!complete)continue
    const u=Math.max(0,Math.min(1,(x-t.xs[i])/(t.xs[i+1]-t.xs[i])))
    const v=Math.max(0,Math.min(1,(y-t.ys[j])/(t.ys[j+1]-t.ys[j])))
    return v>=u ? za+(zc-zd)*u+(zd-za)*v : za+(zb-za)*u+(zc-zb)*v
  }
  return null
}
