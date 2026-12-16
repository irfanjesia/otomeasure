import {
  normalizeAudiometryInformation,
  validateAudiometryInformation,
} from '@/features/audiometry/utils/audiometry'
import {
  normalizeExaminationInformation,
  validateExaminationInformation,
} from '@/features/examination/utils/examination-information'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'
import type {
  ExaminationInformation,
  ReadyExamination,
} from '@/features/examination/types/examination'
import type { ExaminationSummaryData } from '@/features/examination/utils/examination-summary'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
  ExaminationExportData,
} from '../types/export'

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

export function createCombinedExaminationExportData(
  examination: ReadyExamination,
  annotations: Annotation[],
  measurement: MeasurementResult,
  information: ExaminationInformation,
  audiometry: AudiometryInformation,
): CombinedExaminationExportData | null {
  const informationErrors = validateExaminationInformation(information)
  const audiometryErrors = validateAudiometryInformation(audiometry, examination.earSide)

  if (Object.keys(informationErrors).length > 0 || Object.keys(audiometryErrors).length > 0) {
    return null
  }

  const data = createExaminationExportData(examination, annotations, measurement)

  if (!data) return null

  return {
    ...data,
    information: normalizeExaminationInformation(information),
    audiometry: normalizeAudiometryInformation(audiometry, examination.earSide),
  }
}

export function createBilateralExaminationExportData(
  summary: ExaminationSummaryData,
): BilateralExaminationExportData | null {
  if (summary.earSide !== 'bilateral' || summary.ears.length !== 2) return null

  const left = summary.ears.find((ear) => ear.examination.earSide === 'left')
  const right = summary.ears.find((ear) => ear.examination.earSide === 'right')

  if (!left || !right) return null

  const informationErrors = validateExaminationInformation(summary.information)
  const audiometryErrors = validateAudiometryInformation(summary.audiometry, 'bilateral')

  if (Object.keys(informationErrors).length > 0 || Object.keys(audiometryErrors).length > 0) {
    return null
  }

  const leftData = createExaminationExportData(left.examination, left.annotations, left.measurement)
  const rightData = createExaminationExportData(
    right.examination,
    right.annotations,
    right.measurement,
  )

  if (!leftData || !rightData) return null

  const exportedAt = new Date().toISOString()

  return {
    earSide: 'bilateral',
    exportedAt,
    information: normalizeExaminationInformation(summary.information),
    audiometry: normalizeAudiometryInformation(summary.audiometry, 'bilateral'),
    ears: [
      { ...leftData, exportedAt },
      { ...rightData, exportedAt },
    ],
  }
}
