import type { Metadata } from 'next'
import PlanStudio from './PlanStudio'

export const metadata: Metadata = {
  title: 'Plan Studio',
  description: 'Generador paramétrico de planos mineros de AMA.',
}

export default function PlanStudioPage() {
  return <PlanStudio />
}