import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'

import { createExaminationInformation } from './examination-information'

import type { BilateralExaminationData, EarExaminationData, EarSide } from '../types/examination'

export function createEarExaminationData(): EarExaminationData {
  return {
    image: null,
    annotations: [],
  }
}

export function createBilateralExaminationData(): BilateralExaminationData {
  return {
    information: createExaminationInformation(),
    ears: {
      left: createEarExaminationData(),
      right: createEarExaminationData(),
    },
    audiometry: createAudiometryInformation(),
  }
}

export function updateEarExaminationData(
  examination: BilateralExaminationData,
  earSide: EarSide,
  data: EarExaminationData,
): BilateralExaminationData {
  return {
    ...examination,
    ears: {
      ...examination.ears,
      [earSide]: data,
    },
  }
}
