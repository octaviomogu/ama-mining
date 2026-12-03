import type { ReactNode } from 'react'
import StudioHeader from './components/StudioHeader'

export default function ToolsLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <StudioHeader />
      {children}
    </div>
  )
}