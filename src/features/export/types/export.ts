import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementData } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'
import type { EarSide, ExaminationInformation } from '@/features/examination/types/examination'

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

export interface CombinedExaminationExportData extends ExaminationExportData {
  information: ExaminationInformation
  audiometry: AudiometryInformation
}

export interface BilateralExaminationExportData {
  earSide: 'bilateral'
  exportedAt: string
  information: ExaminationInformation
  audiometry: AudiometryInformation
  ears: [ExaminationExportData, ExaminationExportData]
}
