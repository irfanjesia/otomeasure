import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { ReadyExamination } from '@/features/examination/types/examination'

import type { ExaminationExportData } from '../types/export'

export function createExaminationExportData(
  examination: ReadyExamination,
  annotations: Annotation[],
  measurement: MeasurementResult,
): ExaminationExportData | null {
  if (measurement.status !== 'ready') {
    return null
  }

  return {
    earSide: examination.earSide,
    imageName: examination.image.file.name,
    imageWidth: examination.image.width,
    imageHeight: examination.image.height,
    exportedAt: new Date().toISOString(),
    annotations: structuredClone(annotations),
    measurement: structuredClone(measurement.data),
  }
}
