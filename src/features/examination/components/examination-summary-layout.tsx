import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, Download, Plus } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'
import { validateAudiometryInformation } from '@/features/audiometry/utils/audiometry'
import { ExportDialog } from '@/features/export/components/export-dialog'
import {
  createBilateralExaminationExportData,
  createCombinedExaminationExportData,
} from '@/features/export/utils/export-data'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
} from '@/features/export/types/export'

import { validateExaminationInformation } from '../utils/examination-information'

import type { EarSide, ExaminationInformation } from '../types/examination'
import type { ExaminationSummaryData } from '../utils/examination-summary'

import { ExaminationStepLayout } from './examination-step-layout'
import { ExaminationStepNavigation } from './examination-step-navigation'
import { PatientInformationForm } from './patient-information-form'

interface ExaminationSummaryLayoutProps {
  data: ExaminationSummaryData
  onInformationChange: (information: ExaminationInformation) => void
  onBack: () => void
  onNewExamination: () => void
  onEditAudiometry: () => void
  children: ReactNode
}

export function ExaminationSummaryLayout({
  data,
  onInformationChange,
  onBack,
  onNewExamination,
  onEditAudiometry,
  children,
}: ExaminationSummaryLayoutProps) {
  const [exportData, setExportData] = useState<
    CombinedExaminationExportData | BilateralExaminationExportData | null
  >(null)
  const [isNewExaminationOpen, setIsNewExaminationOpen] = useState(false)
  const confirmedNewExaminationRef = useRef(false)
  const newExaminationButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const exportButtonRef = useRef<HTMLButtonElement>(null)
  const patientInformationRef = useRef<HTMLDivElement>(null)

  const expectedSides: EarSide[] = data.earSide === 'bilateral' ? ['left', 'right'] : [data.earSide]
  const measurementsReady =
    data.ears.length === expectedSides.length &&
    expectedSides.every((side) =>
      data.ears.some(
        (ear) => ear.examination.earSide === side && ear.measurement.status === 'ready',
      ),
    )
  const files: Partial<Record<EarSide, File>> = {}

  for (const ear of data.ears) {
    files[ear.examination.earSide] = ear.examination.image.file
  }

  const informationErrors = validateExaminationInformation(data.information)
  const isInformationValid = Object.keys(informationErrors).length === 0

  const audiometryErrors = validateAudiometryInformation(data.audiometry, data.earSide)
  const isAudiometryValid = Object.keys(audiometryErrors).length === 0

  const isExportDisabled = !measurementsReady || !isInformationValid || !isAudiometryValid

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

    const ear = data.ears[0]
    const nextExportData =
      data.earSide === 'bilateral'
        ? createBilateralExaminationExportData(data)
        : ear
          ? createCombinedExaminationExportData(
              ear.examination,
              ear.annotations,
              ear.measurement,
              data.information,
              data.audiometry,
            )
          : null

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
            <div className="flex min-w-0 flex-wrap items-center gap-2 max-[359px]:gap-1">
              <Button
                variant="outline"
                className="max-[359px]:gap-1 max-[359px]:px-2"
                onClick={onBack}
              >
                <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                Back
              </Button>

              <Button
                ref={newExaminationButtonRef}
                variant="outline"
                className="max-[359px]:gap-1 max-[359px]:px-2"
                aria-label="New examination"
                aria-haspopup="dialog"
                onClick={() => setIsNewExaminationOpen(true)}
              >
                <Plus data-icon="inline-start" aria-hidden="true" />
                <span className="max-[359px]:hidden">New examination</span>
                <span className="min-[360px]:hidden">New exam</span>
              </Button>
            </div>
          }
          primaryAction={
            <Button
              ref={exportButtonRef}
              className="max-[359px]:gap-1 max-[359px]:px-2"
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
      {children}

      <div ref={patientInformationRef} className="min-w-0 scroll-mt-20">
        <PatientInformationForm
          information={data.information}
          onChange={onInformationChange}
          wide
        />
      </div>

      <AudiometrySummary
        earSide={data.earSide}
        information={data.audiometry}
        onEdit={onEditAudiometry}
      />

      <AlertDialog
        open={isNewExaminationOpen}
        onOpenChange={setIsNewExaminationOpen}
        onOpenChangeComplete={(open) => {
          if (!open && confirmedNewExaminationRef.current) {
            confirmedNewExaminationRef.current = false
            onNewExamination()
          }
        }}
      >
        <AlertDialogContent initialFocus={cancelButtonRef} finalFocus={newExaminationButtonRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a new examination?</AlertDialogTitle>

            <AlertDialogDescription>
              All current images, annotations, patient information, audiometry findings and notes
              will be cleared. Export any results you want to keep before continuing.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelButtonRef}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                confirmedNewExaminationRef.current = true
                setIsNewExaminationOpen(false)
              }}
            >
              Start new examination
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {exportData && (
        <ExportDialog
          files={files}
          data={exportData}
          onClose={handleExportClose}
          returnFocusRef={exportButtonRef}
        />
      )}
    </ExaminationStepLayout>
  )
}
