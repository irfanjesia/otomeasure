import { Check } from 'lucide-react'

import { cn } from 'cn'

import { EXAMINATION_STEPS } from '../constants/examination'

import type { ExaminationStep } from '../types/examination'

interface ExaminationProgressProps {
  currentStep: ExaminationStep
}

export function ExaminationProgress({ currentStep }: ExaminationProgressProps) {
  const currentIndex = EXAMINATION_STEPS.findIndex((step) => step.id === currentStep)

  return (
    <nav aria-label="Examination progress" className="w-full">
      <ol className="flex items-start">
        {EXAMINATION_STEPS.map((step, index) => {
          const isCurrent = index === currentIndex
          const isCompleted = index < currentIndex

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative min-w-0 flex-1"
            >
              {index < EXAMINATION_STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute top-3.5 left-1/2 h-0.5 w-full',
                    isCompleted ? 'bg-primary' : 'bg-border',
                  )}
                />
              )}

              <div className="relative flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full border text-xs font-medium',
                    isCurrent || isCompleted
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-muted text-muted-foreground',
                  )}
                >
                  {isCompleted ? (
                    <>
                      <Check className="size-4" aria-hidden="true" />
                      <span className="sr-only">Completed</span>
                    </>
                  ) : (
                    index + 1
                  )}
                </span>

                <span
                  className={cn(
                    'text-center text-xs',
                    isCurrent ? 'font-semibold text-primary' : 'text-muted-foreground',
                  )}
                >
                  {step.label}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
