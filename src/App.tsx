import { useEffect, useRef, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'
import { AnnotationWorkspace } from '@/features/annotation/components/annotation-workspace'
import { ExaminationSetup } from '@/features/examination/components/examination-setup'
import type { ExaminationData, ReadyExamination } from '@/features/examination/types/examination'

function App() {
  const [examination, setExamination] = useState<ExaminationData>({
    earSide: null,
    image: null,
  })

  const [activeExamination, setActiveExamination] = useState<ReadyExamination | null>(null)

  const isWorkspace = activeExamination !== null

  const previousWorkspace = useRef(isWorkspace)

  useEffect(() => {
    if (previousWorkspace.current === isWorkspace) return

    previousWorkspace.current = isWorkspace

    const heading = document.querySelector<HTMLElement>('[data-page-heading]')

    heading?.focus()
  }, [isWorkspace])

  return (
    <AppLayout workspaceMode={isWorkspace}>
      {activeExamination ? (
        <AnnotationWorkspace
          examination={activeExamination}
          onBack={() => setActiveExamination(null)}
        />
      ) : (
        <ExaminationSetup
          examination={examination}
          onChange={setExamination}
          onStart={setActiveExamination}
        />
      )}
    </AppLayout>
  )
}

export default App
