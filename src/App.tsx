import { AppLayout } from '@/components/layout/app-layout'

function App() {
  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">New examination</h1>

          <p className="text-sm text-muted-foreground sm:text-base">
            Upload an otoscopic image to begin measuring tympanic membrane perforation.
          </p>
        </div>
      </div>
    </AppLayout>
  )
}

export default App
