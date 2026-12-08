import { ShieldCheck } from 'lucide-react'
import { cn } from 'cn'

interface AppFooterProps {
  workspaceMode?: boolean
}

export function AppFooter({ workspaceMode = false }: AppFooterProps) {
  return (
    <footer className="border-t bg-card">
      <div
        className={cn(
          'mx-auto flex w-full max-w-screen-2xl flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-6 lg:px-8',
          workspaceMode && 'lg:py-2',
        )}
      >
        <p className="text-xs text-muted-foreground">OtoMeasure · Clinical measurement tool</p>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-success" aria-hidden="true" />
          <span>Local image processing</span>
        </div>
      </div>
    </footer>
  )
}
