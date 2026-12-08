import type { ExaminationExportData, ExportFormat } from '../types/export'

export function getExportFileName(data: ExaminationExportData, format: ExportFormat): string {
  const timestamp = data.exportedAt
    .replace(/[-:]/g, '')
    .replace('T', '-')
    .replace(/\.\d+Z$/, 'Z')

  return `otomeasure-${data.earSide}-${timestamp}.${format}`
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
