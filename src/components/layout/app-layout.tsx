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
    <div className="flex min-h-dvh flex-col bg-background">
      <div
        className={cn('sticky top-0 z-30 shrink-0', workspaceMode && '[html:fullscreen_&]:hidden')}
      >
        <AppHeader />
      </div>

      <main className="flex min-w-0 flex-1 flex-col">{children}</main>

      <div className={cn('mt-auto shrink-0', workspaceMode && '[html:fullscreen_&]:hidden')}>
        <AppFooter />
      </div>
    </div>
  )
}
