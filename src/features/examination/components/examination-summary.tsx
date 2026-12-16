import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import type { ExaminationInformation, ReadyExamination } from '../types/examination'

import { ExaminationSummaryLayout } from './examination-summary-layout'
import { OtoscopySummary } from './otoscopy-summary'

interface ExaminationSummaryProps {
  examination: ReadyExamination
  information: ExaminationInformation
  audiometry: AudiometryInformation
  annotations: Annotation[]
  measurement: MeasurementResult
  onInformationChange: (information: ExaminationInformation) => void
  onBack: () => void
  onNewExamination: () => void
  onEditOtoscopy: () => void
  onEditAudiometry: () => void
}

export function ExaminationSummary({
  examination,
  information,
  audiometry,
  annotations,
  measurement,
  onInformationChange,
  onBack,
  onNewExamination,
  onEditOtoscopy,
  onEditAudiometry,
}: ExaminationSummaryProps) {
  return (
    <ExaminationSummaryLayout
      data={{
        earSide: examination.earSide,
        information,
        audiometry,
        ears: [{ examination, annotations, measurement }],
      }}
      onInformationChange={onInformationChange}
      onBack={onBack}
      onNewExamination={onNewExamination}
      onEditAudiometry={onEditAudiometry}
    >
      <section aria-label="Otoscopic findings" className="space-y-4">
        <h2 className="text-lg font-semibold">Otoscopic findings</h2>

        <OtoscopySummary
          examination={examination}
          annotations={annotations}
          measurement={measurement}
          onEdit={onEditOtoscopy}
          showEarTitle
          horizontal
        />
      </section>
    </ExaminationSummaryLayout>
  )
}
