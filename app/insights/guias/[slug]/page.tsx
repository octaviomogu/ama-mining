import { notFound } from 'next/navigation'
import { DetailPage } from '../../../corporate/Corporate'
import { articles,findEntry } from '../../../corporate/catalog'
import { publicMetadata } from '../../../corporate/seo'
const base='/insights/guias'
export const dynamicParams=false
export function generateStaticParams(){return articles.map(entry=>({slug:entry.slug}))}
type Props={params:Promise<{slug:string}>}
export async function generateMetadata({params}:Props){
 const entry=findEntry(base,(await params).slug)
 if(!entry) notFound()
 return publicMetadata(base+'/'+entry.slug,entry.title,entry.description)
}
export default async function Page({params}:Props){
 const entry=findEntry(base,(await params).slug)
 if(!entry) notFound()
 return <DetailPage base={base} entry={entry}/>
}
