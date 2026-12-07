import type { ReactNode } from 'react'

import { cn } from 'cn'

import { AppFooter } from './app-footer'
import { AppHeader } from './app-header'

interface AppLayoutProps {
  children: ReactNode
  workspaceMode?: boolean
}

export function AppLayout({ children, workspaceMode = false }: AppLayoutProps) {
  return (
    <div
      className={cn(
        'flex min-h-dvh flex-col bg-background',
        workspaceMode && 'xl:h-dvh xl:overflow-hidden',
      )}
    >
      <div className="shrink-0">
        <AppHeader />
      </div>

      <main
        className={cn('flex flex-1 flex-col', workspaceMode && 'xl:min-h-0 xl:overflow-y-auto')}
      >
        {children}
      </main>

      <div className="shrink-0">
        <AppFooter />
      </div>
    </div>
  )
}
