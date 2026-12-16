import { useState } from 'react'
import type { RefObject } from 'react'
import {
  Download,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  LoaderCircle,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { cn } from 'cn'

import { formatPercentage } from '@/features/annotation/utils/measurement-format'

import type { EarSide } from '@/features/examination/types/examination'

import { useExaminationExport } from '../hooks/use-examination-export'
import { getExportFileName } from '../utils/file-download'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
  ExportFormat,
} from '../types/export'

const EXPORT_OPTIONS = [
  {
    format: 'pdf',
    title: 'PDF report',
    description:
      'Complete examination report with patient information, annotated image, measurements and audiometry findings.',
    icon: FileText,
    extension: '.pdf',
  },
  {
    format: 'png',
    title: 'Annotated image',
    description: 'Original-resolution image with all annotation boundaries.',
    icon: ImageIcon,
    extension: '.png',
  },
  {
    format: 'csv',
    title: 'Examination data',
    description: 'Patient information, measurements and audiometry findings for spreadsheets.',
    icon: FileSpreadsheet,
    extension: '.csv',
  },
] as const

interface ExportDialogProps {
  files: Partial<Record<EarSide, File>>
  data: CombinedExaminationExportData | BilateralExaminationExportData
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
}

export function ExportDialog({ files, data, onClose, returnFocusRef }: ExportDialogProps) {
  const [format, setFormat] = useState<ExportFormat>('pdf')
  const [isOpen, setIsOpen] = useState(true)

  const { isExporting, error, clearError, exportExamination } = useExaminationExport()

  const isBilateral = data.earSide === 'bilateral'
  const ears = data.earSide === 'bilateral' ? data.ears : [data]
  const earLabel =
    data.earSide === 'bilateral'
      ? 'Bilateral (AU)'
      : data.earSide === 'left'
        ? 'Left ear (AS)'
        : 'Right ear (AD)'
  const fileNames =
    isBilateral && format === 'png'
      ? ears.map((ear) => getExportFileName(data, format, ear.earSide))
      : [getExportFileName(data, format)]

  function handleFormatChange(nextFormat: ExportFormat) {
    setFormat(nextFormat)
    clearError()
  }

  function handleClose() {
    if (isExporting) return

    setIsOpen(false)
  }

  async function handleExport() {
    const success = await exportExamination(files, data, format)

    if (success) {
      setIsOpen(false)
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open, eventDetails) => {
        if (!open) {
          if (isExporting) {
            eventDetails.cancel()

            return
          }

          handleClose()
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        finalFocus={returnFocusRef}
        className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-lg"
        showCloseButton={!isExporting}
      >
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle>Export examination result</DialogTitle>

          <DialogDescription>Choose your preferred export format.</DialogDescription>
        </DialogHeader>

        <div className="-mx-4 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4">
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Ear examined</span>

              <span className="font-medium">{earLabel}</span>
            </div>

            <Separator />

            <div className={cn(isBilateral && 'grid grid-cols-2 gap-3')}>
              {ears.map(({ earSide, measurement }) => (
                <div key={earSide} className="space-y-2">
                  {isBilateral && (
                    <p className="text-sm font-medium">
                      {earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'}
                    </p>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Total perforation</p>

                    <p className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
                      {formatPercentage(measurement.perforationPercentage)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {measurement.perforationCount}{' '}
                      {measurement.perforationCount === 1 ? 'perforation' : 'perforations'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <fieldset disabled={isExporting} className="min-w-0 space-y-2">
            <legend className="sr-only">Export format</legend>

            {EXPORT_OPTIONS.map((option) => {
              const Icon = option.icon
              const isSelected = format === option.format

              return (
                <label
                  key={option.format}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring',
                    isSelected ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
                    isExporting && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-background text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{option.title}</span>

                      <span className="text-xs text-muted-foreground">{option.extension}</span>
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {isBilateral && option.format === 'png'
                        ? 'Two original-resolution images, one for each ear, with all annotation boundaries.'
                        : isBilateral && option.format === 'pdf'
                          ? 'Complete examination report with patient information, both annotated images, measurements and audiometry findings.'
                          : option.description}
                    </p>
                  </div>

                  <input
                    type="radio"
                    name="export-format"
                    value={option.format}
                    checked={isSelected}
                    onChange={() => handleFormatChange(option.format)}
                    className="size-4 shrink-0 accent-primary"
                  />
                </label>
              )
            })}

            <div className="space-y-1 rounded-lg border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">
                {fileNames.length > 1 ? 'File names' : 'File name'}
              </p>

              <div aria-live="polite" className="space-y-1">
                {fileNames.map((fileName) => (
                  <p key={fileName} className="text-sm font-medium wrap-break-word">
                    {fileName}
                  </p>
                ))}
              </div>
              {isBilateral && format === 'png' && (
                <p className="text-xs text-muted-foreground">
                  Your browser may ask you to allow multiple downloads.
                </p>
              )}
            </div>
          </fieldset>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3"
            >
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />

              <div className="space-y-1">
                <p className="text-sm font-medium text-destructive">Export failed</p>

                <p className="text-xs leading-relaxed text-destructive">{error}</p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2">
            <ShieldCheck
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />

            <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>Files are generated locally on your device. Examination data is not uploaded.</p>

              <p>All completed annotations are included, even when hidden in the workspace.</p>

              {format === 'png' ? (
                <p>
                  Patient initials are included in the filename when provided. The image may contain
                  identifying information.
                </p>
              ) : (
                <p>
                  This file contains confidential examination information. Patient initials are
                  included in the filename when provided.
                </p>
              )}
            </div>
          </div>

          {(format === 'csv' || format === 'pdf') && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Exported files contain patient information, examination notes and audiometry findings.
              Handle these files as confidential examination data.
            </p>
          )}
        </div>

        <DialogFooter className="shrink-0">
          <Button variant="outline" disabled={isExporting} onClick={handleClose}>
            Cancel
          </Button>

          <Button onClick={handleExport} disabled={isExporting} aria-busy={isExporting}>
            {isExporting ? (
              <>
                <LoaderCircle
                  data-icon="inline-start"
                  className="animate-spin"
                  aria-hidden="true"
                />
                Generating {format.toUpperCase()}...
              </>
            ) : (
              <>
                <Download data-icon="inline-start" aria-hidden="true" />
                Export {format.toUpperCase()}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
