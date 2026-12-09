import { createEllipse, createRectangle } from '@/features/annotation/utils/__tests__/fixtures'
import { calculateMeasurement } from '@/features/annotation/utils/measurement'
import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'
import { createExaminationInformation } from '@/features/examination/utils/examination-information'

import type { ReadyExamination } from '@/features/examination/types/examination'

import { createExaminationExportData } from '../export-data'

import type { CombinedExaminationExportData } from '../../types/export'

export const TEST_TIMESTAMP = '2026-12-08T15:15:00.000Z'

export function createExportFixture(imageName = 'examination.png') {
  const examination: ReadyExamination = {
    earSide: 'left',
    image: {
      file: new File([], imageName, {
        type: 'image/png',
      }),
      width: 500,
      height: 500,
    },
  }

  const annotations = [
    createRectangle('membrane', 'membrane', 50, 50, 200, 100),
    createRectangle('p1', 'perforation', 60, 60, 50, 40),
    createRectangle('p2', 'perforation', 150, 60, 50, 60),
  ]

  const measurement = calculateMeasurement(
    annotations,
    examination.image.width,
    examination.image.height,
  )

  const data = createExaminationExportData(examination, annotations, measurement)

  if (!data) {
    throw new Error('Unable to create export test fixture.')
  }

  return {
    examination,
    annotations,
    measurement,
    data: {
      ...data,
      exportedAt: TEST_TIMESTAMP,
    },
  }
}

export function createEllipseExportFixture() {
  const { examination } = createExportFixture()

  const annotations = [
    createEllipse('membrane', 'membrane', 250, 250, 100),
    createEllipse('p1', 'perforation', 250, 250, 50),
  ]

  const measurement = calculateMeasurement(
    annotations,
    examination.image.width,
    examination.image.height,
  )

  const data = createExaminationExportData(examination, annotations, measurement)

  if (!data) {
    throw new Error('Unable to create ellipse export fixture.')
  }

  return {
    ...data,
    exportedAt: TEST_TIMESTAMP,
  }
}

export function createCombinedExportFixture(imageName = 'examination.png') {
  const fixture = createExportFixture(imageName)

  const information = createExaminationInformation(new Date(2026, 11, 9))
  const audiometry = createAudiometryInformation()

  const data: CombinedExaminationExportData = {
    ...fixture.data,
    information,
    audiometry,
  }

  return {
    ...fixture,
    data,
  }
}
