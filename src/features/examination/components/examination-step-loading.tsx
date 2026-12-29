import { useLayoutEffect } from 'react'
import { LoaderCircle } from 'lucide-react'

import type { ExaminationStep } from '../types/examination'

const STEP_LOADING_MESSAGES: Record<Exclude<ExaminationStep, 'setup'>, string> = {
  otoscopy: 'Loading examination workspace...',
  audiometry: 'Loading audiometry examination...',
  summary: 'Loading examination summary...',
}

interface ExaminationStepLoadingProps {
  step: Exclude<ExaminationStep, 'setup'>
}

export function ExaminationStepLoading({ step }: ExaminationStepLoadingProps) {
  // A lazy step may replace a much taller page before its content has mounted.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])

  return (
    <div
      role="status"
      className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 px-4 text-center text-sm text-muted-foreground"
    >
      <LoaderCircle className="size-6 motion-safe:animate-spin" aria-hidden="true" />

      <span>{STEP_LOADING_MESSAGES[step]}</span>
    </div>
  )
}
