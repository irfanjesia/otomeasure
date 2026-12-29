import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'

interface ExaminationStepContentProps {
  children: ReactNode
}

export function ExaminationStepContent({ children }: ExaminationStepContentProps) {
  const contentRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })

    contentRef.current
      ?.querySelector<HTMLElement>('[data-page-heading]')
      ?.focus({ preventScroll: true })
  }, [])

  return (
    <div ref={contentRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
      {children}
    </div>
  )
}
