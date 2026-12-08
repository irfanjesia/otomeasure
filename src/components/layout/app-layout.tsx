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
        workspaceMode && 'lg:h-dvh lg:overflow-hidden',
      )}
    >
      <div className="shrink-0">
        <AppHeader workspaceMode={workspaceMode} />
      </div>

      <main
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          workspaceMode && 'lg:min-h-0 lg:overflow-y-auto',
        )}
      >
        {children}
      </main>

      <div className="shrink-0">
        <AppFooter workspaceMode={workspaceMode} />
      </div>
    </div>
  )
}
