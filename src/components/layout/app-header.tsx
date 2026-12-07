import { Scan } from 'lucide-react'

export function AppHeader() {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-18 w-full max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Scan className="size-6" aria-hidden="true" />
          </div>

          <div>
            <p className="text-lg leading-tight font-semibold tracking-tight text-primary">
              OtoMeasure
            </p>

            <p className="text-xs text-muted-foreground">Tympanic Membrane Analysis</p>
          </div>
        </div>

        <span className="hidden text-xs text-muted-foreground sm:inline">
          Clinical measurement tool
        </span>
      </div>
    </header>
  )
}
