import { useRef, useState } from 'react'
import { ArrowLeft, Download, Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import { formatArea, formatPercentage } from '@/features/annotation/utils/measurement-format'
import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'
import { ExportDialog } from '@/features/export/components/export-dialog'
import { createExaminationExportData } from '@/features/export/utils/export-data'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { ExaminationExportData } from '@/features/export/types/export'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import { validateExaminationInformation } from '../utils/examination-information'

import type { ExaminationInformation, ReadyExamination } from '../types/examination'

import { ExaminationProgress } from './examination-progress'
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

  const earLabel = examination.earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'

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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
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

      <PatientInformationForm information={information} onChange={onInformationChange} />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Otoscopic examination</CardTitle>

            <Button variant="outline" size="sm" onClick={onEditOtoscopy}>
              <Pencil data-icon="inline-start" aria-hidden="true" />
              Edit
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Examination side</dt>
              <dd className="font-medium">{earLabel}</dd>
            </div>

            <div className="flex items-start justify-between gap-3">
              <dt className="shrink-0 text-muted-foreground">Image</dt>
              <dd className="min-w-0 text-right font-medium break-all">
                {examination.image.file.name}
              </dd>
            </div>
          </dl>

          <Separator />

          {data ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 rounded-lg bg-primary/5 p-3">
                  <p className="text-xs text-muted-foreground">Total perforation</p>

                  <p className="text-2xl font-semibold text-primary tabular-nums">
                    {formatPercentage(data.perforationPercentage)}
                  </p>
                </div>

                <div className="space-y-1 rounded-lg bg-muted p-3">
                  <p className="text-xs text-muted-foreground">Remaining membrane</p>

                  <p className="text-2xl font-semibold tabular-nums">
                    {formatPercentage(data.remainingPercentage)}
                  </p>
                </div>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Membrane area</dt>
                  <dd className="font-medium tabular-nums">{formatArea(data.membraneArea)}</dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Perforated area</dt>
                  <dd className="font-medium tabular-nums">{formatArea(data.perforatedArea)}</dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Remaining area</dt>
                  <dd className="font-medium tabular-nums">{formatArea(data.remainingArea)}</dd>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Number of perforations</dt>
                  <dd className="font-medium tabular-nums">{data.perforationCount}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="text-sm text-destructive">
              A valid measurement is required before exporting.
            </p>
          )}
        </CardContent>
      </Card>

      <AudiometrySummary information={audiometry} onEdit={onEditAudiometry} />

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
