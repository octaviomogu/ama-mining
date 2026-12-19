import GeoTools from './GeoTools'
import { geoTab } from '../../ama/experience/navigation'
export const metadata = { title: 'Coordenadas y geodesia | AMA Mining', description: 'Coordenadas, datums y preparación de antecedentes de mensura.' }
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string|string[]}>}) {
 const tab=geoTab((await searchParams).tab)
 return <GeoTools key={tab} initialTab={tab}/>
}
