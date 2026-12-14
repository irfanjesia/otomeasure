import type { EarSide } from '@/features/examination/types/examination'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
  ExportFormat,
} from '../types/export'

const EXPORT_SUFFIXES: Record<ExportFormat, string> = {
  pdf: 'Report',
  csv: 'Data',
  png: 'Annotated',
}

function formatExportTimestamp(timestamp: string): string {
  const date = new Date(timestamp)

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid export timestamp.')
  }

  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')

  return `${year}${month}${day}_${hours}${minutes}${seconds}`
}

function sanitizePatientInitials(initials: string): string {
  return initials
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getExportFileName(
  data: CombinedExaminationExportData | BilateralExaminationExportData,
  format: ExportFormat,
  imageEarSide?: EarSide,
): string {
  if (data.earSide === 'bilateral' && format === 'png' && !imageEarSide) {
    throw new Error('An ear side is required for bilateral PNG filenames.')
  }

  const side = format === 'png' && data.earSide === 'bilateral' ? imageEarSide : data.earSide
  const ear = side === 'left' ? 'AS' : side === 'right' ? 'AD' : 'AU'
  const timestamp = formatExportTimestamp(data.exportedAt)
  const suffix = EXPORT_SUFFIXES[format]
  const initials = sanitizePatientInitials(data.information.patient.initials)

  const parts = ['OtoMeasure', initials, ear, timestamp, suffix]

  return `${parts.filter(Boolean).join('_')}.${format}`
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob)

  const link = document.createElement('a')

  link.href = objectUrl
  link.download = fileName

  try {
    document.body.appendChild(link)
    link.click()
  } finally {
    link.remove()

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 1000)
  }
}
