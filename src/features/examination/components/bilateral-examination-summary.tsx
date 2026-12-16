import type { EarSide, ExaminationInformation } from '../types/examination'
import type { ExaminationSummaryData } from '../utils/examination-summary'

import { BilateralOtoscopySummary } from './bilateral-otoscopy-summary'
import { ExaminationSummaryLayout } from './examination-summary-layout'

interface BilateralExaminationSummaryProps {
  data: ExaminationSummaryData
  onInformationChange: (information: ExaminationInformation) => void
  onBack: () => void
  onNewExamination: () => void
  onEditOtoscopy: (ear: EarSide) => void
  onEditAudiometry: () => void
}

export function BilateralExaminationSummary({
  data,
  onInformationChange,
  onBack,
  onNewExamination,
  onEditOtoscopy,
  onEditAudiometry,
}: BilateralExaminationSummaryProps) {
  return (
    <ExaminationSummaryLayout
      data={data}
      onInformationChange={onInformationChange}
      onBack={onBack}
      onNewExamination={onNewExamination}
      onEditAudiometry={onEditAudiometry}
    >
      <BilateralOtoscopySummary ears={data.ears} onEdit={onEditOtoscopy} />
    </ExaminationSummaryLayout>
  )
}
