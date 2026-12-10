import { useRef, useState } from 'react'
import { ArrowLeft, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'
import { validateAudiometryInformation } from '@/features/audiometry/utils/audiometry'
import { ExportDialog } from '@/features/export/components/export-dialog'
import { createCombinedExaminationExportData } from '@/features/export/utils/export-data'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'
import type { CombinedExaminationExportData } from '@/features/export/types/export'

import { validateExaminationInformation } from '../utils/examination-information'

import type { ExaminationInformation, ReadyExamination } from '../types/examination'

import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
import { OtoscopySummary } from './otoscopy-summary'
import { PatientInformationForm } from './patient-information-form'

interface ExaminationSummaryProps {
  examination: ReadyExamination
  information: ExaminationInformation
  audiometry: AudiometryInformation
  annotations: Annotation[]
  measurement: MeasurementResult
  onInformationChange: (information: ExaminationInformation) => void
  onBack: () => void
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
  onEditOtoscopy,
  onEditAudiometry,
}: ExaminationSummaryProps) {
  const [exportData, setExportData] = useState<CombinedExaminationExportData | null>(null)

  const exportButtonRef = useRef<HTMLButtonElement>(null)
  const patientInformationRef = useRef<HTMLDivElement>(null)

  const data = measurement.status === 'ready' ? measurement.data : null

  const informationErrors = validateExaminationInformation(information)
  const isInformationValid = Object.keys(informationErrors).length === 0

  const audiometryErrors = validateAudiometryInformation(audiometry, examination.earSide)
  const isAudiometryValid = Object.keys(audiometryErrors).length === 0

  const isExportDisabled = !data || !isInformationValid || !isAudiometryValid

  function handleReviewPatientInformation() {
    const container = patientInformationRef.current

    if (!container) return

    const invalidField = container.querySelector<HTMLElement>('[aria-invalid="true"]')

    if (invalidField) {
      invalidField.focus()
      invalidField.scrollIntoView({ block: 'center' })
      return
    }

    container.scrollIntoView({ block: 'start' })
  }

  function handleExport() {
    if (isExportDisabled || exportData !== null) return

    const nextExportData = createCombinedExaminationExportData(
      examination,
      annotations,
      measurement,
      information,
      audiometry,
    )

    if (!nextExportData) return

    setExportData(nextExportData)
  }

  function handleExportClose() {
    setExportData(null)
  }

  return (
    <ExaminationStepLayout
      currentStep="summary"
      title="Examination summary"
      description="Review the examination information and findings before exporting."
      navigation={
        <ExaminationStepNavigation
          backAction={
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              Back
            </Button>
          }
          primaryAction={
            <Button
              ref={exportButtonRef}
              disabled={isExportDisabled}
              onClick={handleExport}
              aria-haspopup="dialog"
            >
              <Download data-icon="inline-start" aria-hidden="true" />
              Export
            </Button>
          }
        >
          {!isInformationValid && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-destructive" role="status">
                Correct the invalid patient information before exporting.
              </p>

              <Button variant="outline" size="sm" onClick={handleReviewPatientInformation}>
                Review information
              </Button>
            </div>
          )}

          {!isAudiometryValid && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-destructive" role="status">
                Correct the invalid audiometry findings before exporting.
              </p>

              <Button variant="outline" size="sm" onClick={onEditAudiometry}>
                Review audiometry
              </Button>
            </div>
          )}
        </ExaminationStepNavigation>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <div ref={patientInformationRef} className="min-w-0 scroll-mt-6">
            <PatientInformationForm information={information} onChange={onInformationChange} />
          </div>

          <AudiometrySummary
            earSide={examination.earSide}
            information={audiometry}
            onEdit={onEditAudiometry}
          />
        </div>

        <div className="min-w-0">
          <OtoscopySummary
            examination={examination}
            annotations={annotations}
            measurement={measurement}
            onEdit={onEditOtoscopy}
          />
        </div>
      </div>

      {exportData && (
        <ExportDialog
          file={examination.image.file}
          data={exportData}
          onClose={handleExportClose}
          returnFocusRef={exportButtonRef}
        />
      )}
    </ExaminationStepLayout>
  )
}
