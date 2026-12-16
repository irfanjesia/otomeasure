import { useRef, useState } from 'react'

import type { EarSide } from '@/features/examination/types/examination'

import { generateMeasurementCsv } from '../utils/csv-export'
import { generateExaminationImages } from '../utils/examination-images'
import { downloadBlob, getExportFileName } from '../utils/file-download'
import { generateExaminationPdf } from '../utils/pdf-export'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
  ExportFormat,
} from '../types/export'

export function useExaminationExport() {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exportingRef = useRef(false)

  function clearError() {
    setError(null)
  }

  async function exportExamination(
    files: Partial<Record<EarSide, File>>,
    data: CombinedExaminationExportData | BilateralExaminationExportData,
    format: ExportFormat,
  ): Promise<boolean> {
    if (exportingRef.current) {
      return false
    }

    exportingRef.current = true

    setIsExporting(true)
    setError(null)

    try {
      if (format === 'csv') {
        downloadBlob(generateMeasurementCsv(data), getExportFileName(data, format))
      } else {
        const images = await generateExaminationImages(data, files)

        if (format === 'pdf') {
          const blob = await generateExaminationPdf(data, images)

          downloadBlob(blob, getExportFileName(data, format))
        } else {
          const downloads = images.map(({ earSide, blob }) => ({
            blob,
            fileName: getExportFileName(data, format, earSide),
          }))

          for (const { blob, fileName } of downloads) {
            downloadBlob(blob, fileName)
          }
        }
      }

      return true
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to export the examination result. Please try again.',
      )

      return false
    } finally {
      exportingRef.current = false

      setIsExporting(false)
    }
  }

  return {
    isExporting,
    error,
    clearError,
    exportExamination,
  }
}
