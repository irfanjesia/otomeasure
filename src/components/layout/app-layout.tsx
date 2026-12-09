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
        workspaceMode && '[html:fullscreen_&]:h-dvh',
      )}
    >
      <div className={cn('shrink-0', workspaceMode && '[html:fullscreen_&]:hidden')}>
        <AppHeader />
      </div>

      <main
        className={cn(
          'flex min-w-0 flex-1 flex-col',
          workspaceMode && 'lg:min-h-0 lg:overflow-y-auto',
          workspaceMode && '[html:fullscreen_&]:min-h-0 [html:fullscreen_&]:overflow-y-auto',
        )}
      >
        {children}
      </main>

      <div className={cn('shrink-0', workspaceMode && '[html:fullscreen_&]:hidden')}>
        <AppFooter />
      </div>
    </div>
  )
}
