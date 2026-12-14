import { calculateMeasurement } from '@/features/annotation/utils/measurement'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

import type {
  BilateralExaminationData,
  EarSide,
  ExaminationInformation,
  ExaminationSide,
  ReadyExamination,
} from '../types/examination'

export interface EarExaminationSummary {
  examination: ReadyExamination
  annotations: Annotation[]
  measurement: MeasurementResult
}

export interface ExaminationSummaryData {
  earSide: ExaminationSide
  information: ExaminationInformation
  audiometry: AudiometryInformation
  ears: EarExaminationSummary[]
}

export function createExaminationSummaryData(
  examination: BilateralExaminationData,
  earSide: ExaminationSide,
): ExaminationSummaryData | null {
  const examinedEars: EarSide[] = earSide === 'bilateral' ? ['left', 'right'] : [earSide]
  const ears: EarExaminationSummary[] = []

  for (const side of examinedEars) {
    const { image, annotations } = examination.ears[side]

    if (!image) return null

    ears.push({
      examination: { earSide: side, image },
      annotations,
      measurement: calculateMeasurement(annotations, image.width, image.height),
    })
  }

  return {
    earSide,
    information: examination.information,
    audiometry: examination.audiometry,
    ears,
  }
}
