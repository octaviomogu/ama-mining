import type { ReactNode } from 'react'
import ExperienceHeader from './experience/ExperienceHeader'
import ExperienceTheme from './experience/ExperienceTheme'

export default function AmaLayout({children}:{children:ReactNode}) {
  return <ExperienceTheme>
    <ExperienceHeader />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-7 sm:py-9">{children}</main>
  </ExperienceTheme>
}
