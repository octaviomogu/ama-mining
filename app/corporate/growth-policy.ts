import { publicPaths, SITE } from './catalog'
export const campaigns = ['linkedin','invitacion','evento'] as const
export type Campaign = typeof campaigns[number]
export const campaignPaths = campaigns.map(channel=>'/comunidad/'+channel)
export const consentKey = 'ama-growth-analytics-v1'
export const consentEvent = 'ama-growth-consent'
export function isCampaign(value:string): value is Campaign {
 return campaigns.some(channel=>channel===value)
}
export function measuredURL(raw:string):string|null {
 try {
  const url=new URL(raw)
  if(url.protocol!=='https:' || url.username || url.password || url.port || !['amamining.com','www.amamining.com'].includes(url.hostname)) return null
  const path=url.pathname.replace(/\/$/,'')||'/'
  if(!publicPaths.includes(path)&&!campaignPaths.includes(path))return null
  return SITE+(path==='/'?'':path)
 } catch {return null}
}
export function verificationToken(value:string|undefined):string|undefined {
 return value && /^[\w-]{10,200}$/.test(value) ? value : undefined
}
