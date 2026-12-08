import { ShieldCheck } from 'lucide-react'

export function AppFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex w-full max-w-screen-2xl flex-col items-center justify-between gap-2 px-4 py-3 sm:flex-row sm:px-6 sm:py-2 lg:px-8">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Irfan Jesia Abyakta
        </p>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-success" aria-hidden="true" />

          <span>Local image processing</span>
        </div>
      </div>
    </footer>
  )
}
