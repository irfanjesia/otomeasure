import { Scan } from 'lucide-react'
import { cn } from 'cn'

interface AppHeaderProps {
  workspaceMode?: boolean
}

export function AppHeader({ workspaceMode = false }: AppHeaderProps) {
  return (
    <header className="border-b bg-card">
      <div
        className={cn(
          'mx-auto flex h-18 w-full max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8',
          workspaceMode && 'lg:h-14',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground',
              workspaceMode && 'lg:size-9',
            )}
          >
            <Scan className="size-6" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <p className="text-lg leading-tight font-semibold tracking-tight text-primary">
              OtoMeasure
            </p>

            <p className="text-xs text-muted-foreground">Tympanic Membrane Analysis</p>
          </div>
        </div>

        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
          Clinical measurement tool
        </span>
      </div>
    </header>
  )
}
