import type { ReactNode } from 'react'

import { AppFooter } from './app-footer'
import { AppHeader } from './app-header'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <AppHeader />

      <main className="flex flex-1 flex-col">{children}</main>

      <AppFooter />
    </div>
  )
}
