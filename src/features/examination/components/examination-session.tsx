import { useEffect, useRef, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'

import { AnnotationWorkspace } from '@/features/annotation/components/annotation-workspace'
import { useAnnotations } from '@/features/annotation/hooks/use-annotations'

import type { ReadyExamination } from '../types/examination'

interface ExaminationSessionProps {
  examination: ReadyExamination
  onBack: () => void
}

export function ExaminationSession({ examination, onBack }: ExaminationSessionProps) {
  const annotationState = useAnnotations()

  const [hiddenAnnotationIds, setHiddenAnnotationIds] = useState<Set<string>>(() => new Set())

  const sessionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    sessionRef.current?.querySelector<HTMLElement>('[data-page-heading]')?.focus()
  }, [])

  return (
    <AppLayout workspaceMode>
      <div ref={sessionRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AnnotationWorkspace
          examination={examination}
          annotationState={annotationState}
          hiddenAnnotationIds={hiddenAnnotationIds}
          setHiddenAnnotationIds={setHiddenAnnotationIds}
          onBack={onBack}
        />
      </div>
    </AppLayout>
  )
}
