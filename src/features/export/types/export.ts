import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementData } from '@/features/annotation/types/measurement'
import type { EarSide } from '@/features/examination/types/examination'

export type ExportFormat = 'pdf' | 'png' | 'csv'

export interface ExaminationExportData {
  earSide: EarSide
  imageName: string
  imageWidth: number
  imageHeight: number
  exportedAt: string
  annotations: Annotation[]
  measurement: MeasurementData
}
