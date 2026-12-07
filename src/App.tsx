import { useState } from 'react'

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

  return (
    <AppLayout workspaceMode={activeExamination !== null}>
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
