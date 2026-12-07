import { Button } from '@/components/ui/button'

function App() {
  return (
    <main className="min-h-screen bg-background px-6 py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-2">
          <p className="text-sm font-semibold text-primary">OtoMeasure</p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Clinical Blue Design System
          </h1>

          <p className="text-muted-foreground">Tympanic membrane analysis and image annotation.</p>
        </header>

        <section className="space-y-5 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Buttons</h2>

          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Delete</Button>
            <Button disabled>Disabled</Button>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Brand colors</h2>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-2">
              <div className="h-20 rounded-lg bg-primary" />
              <p className="text-sm font-medium">Primary</p>
            </div>

            <div className="space-y-2">
              <div className="h-20 rounded-lg bg-primary-hover" />
              <p className="text-sm font-medium">Deep blue</p>
            </div>

            <div className="space-y-2">
              <div className="h-20 rounded-lg bg-accent" />
              <p className="text-sm font-medium">Accent</p>
            </div>

            <div className="space-y-2">
              <div className="h-20 rounded-lg border bg-background" />
              <p className="text-sm font-medium">Background</p>
            </div>
          </div>
        </section>

        <section className="space-y-5 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Clinical annotation</h2>

          <div className="flex min-h-40 flex-wrap items-center justify-center gap-8 rounded-lg bg-canvas p-6 text-canvas-foreground">
            <div className="flex items-center gap-3">
              <span className="size-4 rounded-full bg-annotation-membrane" />
              <span className="text-sm">Tympanic membrane</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="size-4 rounded-full bg-annotation-perforation" />
              <span className="text-sm">Perforation</span>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Measurement preview</h2>

          <div>
            <p className="text-4xl font-semibold text-primary tabular-nums">33.0%</p>

            <p className="mt-1 text-sm text-muted-foreground">Example perforated area</p>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-[33%] rounded-full bg-primary" />
          </div>

          <p className="text-sm text-muted-foreground">67.0% remaining membrane</p>
        </section>

        <footer className="text-center text-xs text-muted-foreground">
          OtoMeasure · Design system preview
        </footer>
      </div>
    </main>
  )
}

export default App
