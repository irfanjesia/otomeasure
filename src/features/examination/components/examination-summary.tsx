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

import { ExaminationProgress } from './examination-progress'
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

  const audiometryErrors = validateAudiometryInformation(audiometry)
  const isAudiometryValid = Object.keys(audiometryErrors).length === 0

  const isExportDisabled = !data || !isInformationValid || !isAudiometryValid || exportData !== null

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
    if (isExportDisabled) return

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="space-y-1">
        <h1
          tabIndex={-1}
          data-page-heading
          className="text-2xl font-semibold tracking-tight focus:outline-none"
        >
          Examination summary
        </h1>

        <p className="text-sm text-muted-foreground">
          Review the examination information and findings before exporting.
        </p>
      </header>

      <div className="mx-auto w-full max-w-xl">
        <ExaminationProgress currentStep="summary" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <div ref={patientInformationRef} className="min-w-0 scroll-mt-6">
            <PatientInformationForm information={information} onChange={onInformationChange} />
          </div>

          <AudiometrySummary information={audiometry} onEdit={onEditAudiometry} />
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

      <footer className="sticky bottom-0 z-10 -mx-4 space-y-3 border-t bg-background px-4 py-3 sm:-mx-6 sm:px-6">
        <p className="text-xs text-muted-foreground">
          Patient information and audiometry findings are retained during this examination but are
          not yet included in exported files.
        </p>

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

        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back
          </Button>

          <Button
            ref={exportButtonRef}
            disabled={isExportDisabled}
            onClick={handleExport}
            aria-haspopup="dialog"
          >
            <Download data-icon="inline-start" aria-hidden="true" />
            Export
          </Button>
        </div>
      </footer>

      {exportData && (
        <ExportDialog
          file={examination.image.file}
          data={exportData}
          onClose={handleExportClose}
          returnFocusRef={exportButtonRef}
        />
      )}
    </div>
  )
}
