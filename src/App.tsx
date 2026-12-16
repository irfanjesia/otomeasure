import { useEffect, useRef, useState } from 'react'

import { AppLayout } from '@/components/layout/app-layout'

import { ExaminationSession } from '@/features/examination/components/examination-session'
import { ExaminationSetup } from '@/features/examination/components/examination-setup'
import { createExaminationSetupData } from '@/features/examination/utils/examination-setup'

import type { ReadyExaminationSetup } from '@/features/examination/types/examination'

function App() {
  const [examination, setExamination] = useState(createExaminationSetupData)
  const [activeExamination, setActiveExamination] = useState<ReadyExaminationSetup | null>(null)

  const isWorkspace = activeExamination !== null

  const previousWorkspace = useRef(isWorkspace)

  useEffect(() => {
    if (previousWorkspace.current === isWorkspace) return

    previousWorkspace.current = isWorkspace

    if (!isWorkspace) {
      window.scrollTo({ top: 0, behavior: 'instant' })

      document.querySelector<HTMLElement>('[data-page-heading]')?.focus({ preventScroll: true })
    }
  }, [isWorkspace])

  function handleNewExamination() {
    setExamination(createExaminationSetupData())
    setActiveExamination(null)
  }

  if (activeExamination) {
    return (
      <ExaminationSession
        examination={activeExamination}
        onBack={() => setActiveExamination(null)}
        onNewExamination={handleNewExamination}
      />
    )
  }

  return (
    <AppLayout>
      <ExaminationSetup
        examination={examination}
        onChange={setExamination}
        onStart={setActiveExamination}
      />
    </AppLayout>
  )
}

export default App
