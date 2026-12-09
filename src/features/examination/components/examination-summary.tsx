import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

import { ExaminationProgress } from './examination-progress'

import type { ReadyExamination } from '../types/examination'

interface ExaminationSummaryProps {
  examination: ReadyExamination
  onBack: () => void
  onEditOtoscopy: () => void
}

export function ExaminationSummary({
  examination,
  onBack,
  onEditOtoscopy,
}: ExaminationSummaryProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="space-y-1">
        <h1
          tabIndex={-1}
          data-page-heading
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          Examination summary
        </h1>

        <p className="text-sm text-muted-foreground">
          Review the examination information and findings.
        </p>
      </header>

      <div className="mx-auto w-full max-w-xl">
        <ExaminationProgress currentStep="summary" />
      </div>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="font-medium">Otoscopic examination</h2>

          <p className="text-sm text-muted-foreground">
            {examination.earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
          </p>

          <Button variant="outline" onClick={onEditOtoscopy}>
            Edit otoscopic examination
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h2 className="font-medium">Audiometry examination</h2>

          <p className="text-sm text-muted-foreground">No audiometry findings recorded.</p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back
        </Button>
      </div>
    </div>
  )
}
