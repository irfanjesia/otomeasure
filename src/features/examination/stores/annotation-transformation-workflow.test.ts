import { describe, expect, it } from 'vitest'

import { createEllipse } from '@/features/annotation/utils/__tests__/fixtures'
import { getPreviewAnnotations } from '@/features/annotation/utils/annotation-preview'
import {
  getAnnotationArea,
  resizeAnnotation,
  translateAnnotation,
} from '@/features/annotation/utils/geometry'
import { calculateMeasurement } from '@/features/annotation/utils/measurement'
import { generateMeasurementCsv } from '@/features/export/utils/csv-export'
import { createBilateralExaminationExportData } from '@/features/export/utils/export-data'

import { createExaminationSummaryData } from '../utils/examination-summary'
import { createExaminationStore } from './examination-store'

import type { ExaminationImage } from '../types/examination'

function createImage(name: string, size: number): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: size, height: size }
}

function createCompletedStore() {
  const store = createExaminationStore()

  const left = {
    ...createImage('left-cropped.png', 200),
    preparation: {
      original: createImage('left-original.png', 500),
      crop: { x: 100, y: 150, width: 200, height: 200 },
    },
  }

  store.getState().startExamination({
    earSide: 'bilateral',
    images: { left, right: createImage('right.png', 400) },
  })

  for (const side of ['left', 'right'] as const) {
    const center = side === 'left' ? 100 : 200

    store.getState().dispatchAnnotation(side, {
      type: 'add',
      annotation: createEllipse('membrane', 'membrane', center, center, center * 0.8),
    })
    store.getState().dispatchAnnotation(side, {
      type: 'add',
      annotation: createEllipse(
        'perforation',
        'perforation',
        center,
        center,
        side === 'left' ? 20 : 80,
      ),
    })
  }

  return store
}

function readSummary(store: ReturnType<typeof createCompletedStore>) {
  const summary = createExaminationSummaryData(store.getState().examination, 'bilateral')

  if (!summary) throw new Error('Expected a bilateral summary')

  return summary
}

function readExport(store: ReturnType<typeof createCompletedStore>) {
  const data = createBilateralExaminationExportData(readSummary(store))

  if (!data) throw new Error('Expected valid bilateral export data')

  return data
}

describe('bilateral annotation transformation workflow', () => {
  it('keeps previews out of summaries and exports until a single update', async () => {
    const store = createCompletedStore()
    const before = store.getState()
    const left = before.examination.ears.left.annotations
    const right = before.examination.ears.right.annotations
    const beforeExport = readExport(store)

    const resized = resizeAnnotation(left[1], 'right', { x: 20, y: 0 }, 200, 200)
    const preview = { source: left, annotation: resized }
    const displayed = getPreviewAnnotations(left, preview)
    const measurement = calculateMeasurement(displayed, 200, 200)

    if (measurement.status !== 'ready') throw new Error('Expected a ready preview')

    expect(measurement.data.perforationPercentage).toBeCloseTo(14.0625)
    expect(getPreviewAnnotations(right, preview)).toBe(right)
    expect(store.getState()).toBe(before)

    const duringExport = readExport(store)

    expect(duringExport.ears[0].annotations).toEqual(beforeExport.ears[0].annotations)
    expect(duringExport.ears[0].measurement).toEqual(beforeExport.ears[0].measurement)
    expect(duringExport.ears[1].measurement).toEqual(beforeExport.ears[1].measurement)

    store.getState().dispatchAnnotation('left', { type: 'update', annotation: resized })

    const committed = store.getState()
    const committedExport = readExport(store)

    expect(committed.annotationHistories.left.past).toHaveLength(
      before.annotationHistories.left.past.length + 1,
    )
    expect(committed.annotationHistories.right).toBe(before.annotationHistories.right)
    expect(committed.examination.ears.right).toBe(before.examination.ears.right)
    expect(committedExport.ears[0].annotations).toEqual(displayed)
    expect(committedExport.ears[0].measurement).toEqual(measurement.data)
    expect(committedExport.ears[0].imageName).toBe('left-cropped.png')
    expect(committedExport.ears[0].imageWidth).toBe(200)
    expect(committedExport.ears[0].imageHeight).toBe(200)
    expect(committedExport.ears[0].measurement.perforatedArea).toBeCloseTo(
      getAnnotationArea(committedExport.ears[0].annotations[1]),
    )
    expect(committedExport.ears[1].measurement).toEqual(beforeExport.ears[1].measurement)
    expect(beforeExport.ears[0].measurement.perforationPercentage).toBeCloseTo(6.25)

    const csv = await generateMeasurementCsv(committedExport).text()
    const [header, leftRow, rightRow] = csv
      .trim()
      .split('\r\n')
      .map((row) => row.split(','))

    const percentageIndex = header.indexOf('"total_perforation_percentage"')
    const earIndex = header.indexOf('"ear_side"')

    expect(leftRow[earIndex]).toBe('"left"')
    expect(rightRow[earIndex]).toBe('"right"')
    expect(Number(leftRow[percentageIndex])).toBeCloseTo(14.0625)
    expect(Number(rightRow[percentageIndex])).toBeCloseTo(25)

    store.getState().setActiveEar('right')
    store.getState().dispatchAnnotation('left', { type: 'undo' })

    expect(readExport(store).ears[0].measurement).toEqual(beforeExport.ears[0].measurement)
    expect(readExport(store).ears[1].measurement).toEqual(beforeExport.ears[1].measurement)

    store.getState().dispatchAnnotation('left', { type: 'redo' })

    expect(readExport(store).ears[0].measurement).toEqual(committedExport.ears[0].measurement)
    expect(committedExport.ears[0].annotations).toEqual(displayed)
  })

  it('isolates invalid preview and committed boundary corrections from the other ear', () => {
    const store = createCompletedStore()
    const original = store.getState().examination.ears.left.annotations
    const right = readSummary(store).ears[1]
    const moved = translateAnnotation(original[1], { x: 80, y: 0 })
    const preview = getPreviewAnnotations(original, { source: original, annotation: moved })

    expect(calculateMeasurement(preview, 200, 200).status).toBe('invalid')
    expect(readSummary(store).ears[0].measurement.status).toBe('ready')
    expect(readSummary(store).ears[1]).toEqual(right)
    expect(createBilateralExaminationExportData(readSummary(store))).not.toBeNull()

    store.getState().dispatchAnnotation('left', { type: 'update', annotation: moved })

    expect(readSummary(store).ears[0].measurement.status).toBe('invalid')
    expect(readSummary(store).ears[1]).toEqual(right)
    expect(createBilateralExaminationExportData(readSummary(store))).toBeNull()

    store.getState().dispatchAnnotation('left', { type: 'undo' })

    expect(readSummary(store).ears[0].measurement.status).toBe('ready')
    expect(createBilateralExaminationExportData(readSummary(store))).not.toBeNull()

    store.getState().dispatchAnnotation('left', { type: 'redo' })

    expect(readSummary(store).ears[0].measurement.status).toBe('invalid')
    expect(readSummary(store).ears[1]).toEqual(right)
  })

  it('ignores an outdated preview after replacing a cropped ear image', () => {
    const store = createCompletedStore()
    const before = store.getState()
    const original = before.examination.ears.left.annotations
    const preview = {
      source: original,
      annotation: resizeAnnotation(original[1], 'right', { x: 20, y: 0 }, 200, 200),
    }

    store.getState().setEarImage('left', createImage('left-original.png', 500))

    const after = store.getState()

    expect(after.examination.ears.left.annotations).toEqual([])
    expect(after.annotationHistories.left).toEqual({ past: [], present: [], future: [] })
    expect(getPreviewAnnotations(after.examination.ears.left.annotations, preview)).toBe(
      after.examination.ears.left.annotations,
    )
    expect(after.examination.ears.right).toBe(before.examination.ears.right)
    expect(after.annotationHistories.right).toBe(before.annotationHistories.right)
  })
})
