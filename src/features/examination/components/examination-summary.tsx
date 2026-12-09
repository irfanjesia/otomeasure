import { useRef, useState } from 'react'
import { ArrowLeft, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'

import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'
import { ExportDialog } from '@/features/export/components/export-dialog'
import { createExaminationExportData } from '@/features/export/utils/export-data'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'
import type { ExaminationExportData } from '@/features/export/types/export'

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
  const [exportData, setExportData] = useState<ExaminationExportData | null>(null)

  const exportButtonRef = useRef<HTMLButtonElement>(null)

  const data = measurement.status === 'ready' ? measurement.data : null

  const informationErrors = validateExaminationInformation(information)

  const isInformationValid = Object.keys(informationErrors).length === 0

  function handleExport() {
    if (exportData || !isInformationValid) return

    const data = createExaminationExportData(examination, annotations, measurement)

    if (!data) return

    setExportData(data)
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
          <PatientInformationForm information={information} onChange={onInformationChange} />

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

      <p className="text-xs text-muted-foreground">
        Patient information and audiometry findings are retained during this examination but are not
        yet included in exported files.
      </p>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Back
        </Button>

        <Button
          ref={exportButtonRef}
          disabled={!data || !isInformationValid || exportData !== null}
          onClick={handleExport}
          aria-haspopup="dialog"
        >
          <Download data-icon="inline-start" aria-hidden="true" />
          Export
        </Button>
      </div>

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
