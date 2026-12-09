import { useRef, useState } from 'react'

import { generateAnnotatedImage } from '../utils/annotated-image'
import { generateMeasurementCsv } from '../utils/csv-export'
import { downloadBlob, getExportFileName } from '../utils/file-download'
import { generateMeasurementPdf } from '../utils/pdf-export'

import type { CombinedExaminationExportData, ExportFormat } from '../types/export'

export function useExaminationExport() {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exportingRef = useRef(false)

  function clearError() {
    setError(null)
  }

  async function exportExamination(
    file: File,
    data: CombinedExaminationExportData,
    format: ExportFormat,
  ): Promise<boolean> {
    if (exportingRef.current) {
      return false
    }

    exportingRef.current = true

    setIsExporting(true)
    setError(null)

    try {
      let blob: Blob

      switch (format) {
        case 'csv':
          blob = generateMeasurementCsv(data)
          break

        case 'png':
          blob = await generateAnnotatedImage(file, data)
          break

        case 'pdf': {
          const annotatedImage = await generateAnnotatedImage(file, data)

          blob = await generateMeasurementPdf(data, annotatedImage)
          break
        }
      }

      downloadBlob(blob, getExportFileName(data, format))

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
