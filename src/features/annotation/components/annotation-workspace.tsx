import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ReadyExamination } from '@/features/examination/types/examination'

interface AnnotationWorkspaceProps {
  examination: ReadyExamination
  onBack: () => void
}

export function AnnotationWorkspace({ examination, onBack }: AnnotationWorkspaceProps) {
  const { earSide, image } = examination

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="Back to examination setup"
          >
            <ArrowLeft />
          </Button>

          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Examination workspace
            </h1>

            <p className="truncate text-sm text-muted-foreground">{image.file.name}</p>
          </div>
        </div>

        <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary">
          {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
        </div>
      </header>

      <div className="flex min-h-96 items-center justify-center rounded-xl border bg-card p-6">
        <div className="space-y-2 text-center">
          <p className="font-medium">Annotation workspace</p>

          <p className="text-sm text-muted-foreground">
            Image dimensions: {image.width} × {image.height} px
          </p>
        </div>
      </div>
    </div>
  )
}
