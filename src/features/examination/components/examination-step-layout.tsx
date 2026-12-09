import type { ReactNode } from 'react'

import { cn } from 'cn'

import type { ExaminationStep } from '../types/examination'

import { ExaminationProgress } from './examination-progress'

interface ExaminationStepLayoutProps {
  currentStep: ExaminationStep
  title: string
  description?: string
  children: ReactNode
  navigation: ReactNode
  className?: string
}

export function ExaminationStepLayout({
  currentStep,
  title,
  description,
  children,
  navigation,
  className,
}: ExaminationStepLayoutProps) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full min-w-0 flex-1 flex-col gap-5 px-4 pt-5 sm:gap-6 sm:px-6 sm:pt-6 lg:px-8',
        className,
      )}
    >
      <header className="shrink-0 space-y-1">
        <h1
          tabIndex={-1}
          data-page-heading
          className="text-2xl font-semibold tracking-tight focus:outline-none sm:text-3xl"
        >
          {title}
        </h1>

        {description && <p className="text-sm text-muted-foreground sm:text-base">{description}</p>}
      </header>

      <div className="mx-auto w-full max-w-xl shrink-0">
        <ExaminationProgress currentStep={currentStep} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-5 sm:gap-6">{children}</div>

      {navigation}
    </div>
  )
}
