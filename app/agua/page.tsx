import type { Metadata } from 'next'
import WaterIntake from './WaterIntake'
export const metadata:Metadata={title:'AMA Water Studio | Derechos de agua',description:'Solicita una evaluación profesional de derechos de aprovechamiento de aguas en Chile.',robots:{index:false,follow:false}}
export default function Page(){return <WaterIntake/>}
