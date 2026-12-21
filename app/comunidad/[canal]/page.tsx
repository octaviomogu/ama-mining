import { notFound } from 'next/navigation'
import { publicMetadata } from '../../corporate/seo'
import { campaigns, isCampaign } from '../../corporate/growth-policy'
import { CommunityPage } from '../../corporate/GrowthPages'
export const dynamicParams=false
export function generateStaticParams(){return campaigns.map(canal=>({canal}))}
export const metadata={...publicMetadata('/comunidad','AMA Mining Studio Professional Beta','Conoce la plataforma de prueba profesional de AMA Mining.'),robots:{index:false,follow:true,googleBot:{index:false,follow:true}}}
export default async function Page({params}:{params:Promise<{canal:string}>}){
 const {canal}=await params
 if(!isCampaign(canal))notFound()
 return <CommunityPage channel={canal}/>
}
