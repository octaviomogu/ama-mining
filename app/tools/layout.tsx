import type { ReactNode } from 'react'
import StudioHeader from './components/StudioHeader'
import ExperienceTheme from '../ama/experience/ExperienceTheme'

export default function ToolsLayout({children}:{children:ReactNode}) {
  return <ExperienceTheme>
    <StudioHeader />
    {children}
  </ExperienceTheme>
}
