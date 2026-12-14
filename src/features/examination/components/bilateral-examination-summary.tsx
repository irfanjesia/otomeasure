import { ArrowLeft, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'

import type { EarSide, ExaminationInformation } from '../types/examination'
import type { ExaminationSummaryData } from '../utils/examination-summary'

import { BilateralOtoscopySummary } from './bilateral-otoscopy-summary'
import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
import { PatientInformationForm } from './patient-information-form'

interface BilateralExaminationSummaryProps {
  data: ExaminationSummaryData
  onInformationChange: (information: ExaminationInformation) => void
  onBack: () => void
  onEditOtoscopy: (ear: EarSide) => void
  onEditAudiometry: () => void
}

export function BilateralExaminationSummary({
  data,
  onInformationChange,
  onBack,
  onEditOtoscopy,
  onEditAudiometry,
}: BilateralExaminationSummaryProps) {
  return (
    <ExaminationStepLayout
      currentStep="summary"
      title="Examination summary"
      description="Review the examination information and findings for both ears."
      navigation={
        <ExaminationStepNavigation
          backAction={
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          }
          primaryAction={
            <Button disabled>
              <Download data-icon="inline-start" aria-hidden="true" />
              Export
            </Button>
          }
        >
          <p className="text-xs text-muted-foreground" role="status">
            Bilateral report export is not available yet.
          </p>
        </ExaminationStepNavigation>
      }
    >
      <BilateralOtoscopySummary ears={data.ears} onEdit={onEditOtoscopy} />

      <div className="flex min-w-0 flex-col gap-6">
        <PatientInformationForm
          information={data.information}
          onChange={onInformationChange}
          wide
        />

        <AudiometrySummary
          earSide={data.earSide}
          information={data.audiometry}
          onEdit={onEditAudiometry}
        />
      </div>
    </ExaminationStepLayout>
  )
}
