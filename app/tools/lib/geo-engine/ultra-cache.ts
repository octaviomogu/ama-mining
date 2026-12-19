// Best-effort, bounded, per-instance cache; never stored on disk or in the account database.
export class UltraCache {
 private entries=new Map<string,{json:string;bytes:number;expires:number}>()
 private bytes=0
 private readonly maxBytes:number
 private readonly maxEntries:number
 private readonly now:()=>number
 constructor(maxBytes=12_000_000,maxEntries=32,now=Date.now){this.maxBytes=maxBytes;this.maxEntries=maxEntries;this.now=now}
 private remove(key:string){const item=this.entries.get(key);if(item){this.bytes-=item.bytes;this.entries.delete(key)}}
 get(key:string):string|undefined{
  const item=this.entries.get(key)
  if(!item)return undefined
  if(item.expires<=this.now()){this.remove(key);return undefined}
  this.entries.delete(key);this.entries.set(key,item)
  return item.json
 }
 set(key:string,json:string,seconds:number){
  this.remove(key)
  // UTF-16 in-memory upper estimate; keep a hard bound.
  const size=json.length*2
  if(seconds<=0||size>this.maxBytes)return
  for(const [k,v] of this.entries)if(v.expires<=this.now())this.remove(k)
  while(this.entries.size>=this.maxEntries||this.bytes+size>this.maxBytes){
   const oldest=this.entries.keys().next().value as string|undefined
   if(oldest===undefined)break
   this.remove(oldest)
  }
  this.entries.set(key,{json,bytes:size,expires:this.now()+seconds*1000});this.bytes+=size
 }
}
