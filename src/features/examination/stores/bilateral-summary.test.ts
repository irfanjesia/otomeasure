import { describe, expect, it } from 'vitest'

import { createAudiometryInformation } from '@/features/audiometry/utils/audiometry'

import type { EllipseAnnotation } from '@/features/annotation/types/annotation'

import { createExaminationSummaryData } from '../utils/examination-summary'
import { createExaminationStore } from './examination-store'

import type { EarSide, ExaminationImage } from '../types/examination'

function createImage(name: string): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: 200, height: 200 }
}

function createEllipse(target: EllipseAnnotation['target'], radius: number): EllipseAnnotation {
  return {
    id: target,
    target,
    type: 'ellipse',
    center: { x: 100, y: 100 },
    radiusX: radius,
    radiusY: radius,
  }
}

function createCompletedStore() {
  const store = createExaminationStore()

  store.getState().startExamination({
    earSide: 'bilateral',
    images: { left: createImage('left.png'), right: createImage('right.png') },
  })

  for (const side of ['left', 'right'] as const) {
    store.getState().dispatchAnnotation(side, {
      type: 'add',
      annotation: createEllipse('membrane', 80),
    })
    store.getState().dispatchAnnotation(side, {
      type: 'add',
      annotation: createEllipse('perforation', side === 'left' ? 20 : 40),
    })
  }

  return store
}

function readSummary(store: ReturnType<typeof createExaminationStore>) {
  const { examination, examinationSide } = store.getState()

  if (!examinationSide) return null

  return createExaminationSummaryData(examination, examinationSide)
}

function readPercentage(store: ReturnType<typeof createExaminationStore>, side: EarSide) {
  const measurement = readSummary(store)?.ears.find(
    (ear) => ear.examination.earSide === side,
  )?.measurement

  if (measurement?.status !== 'ready') throw new Error('Expected a ready measurement')

  return measurement.data.perforationPercentage
}

describe('bilateral examination summary session', () => {
  it('keeps both findings in the same order when switching the active ear', () => {
    const store = createCompletedStore()
    const summary = readSummary(store)

    expect(summary?.ears.map((ear) => ear.examination.earSide)).toEqual(['left', 'right'])
    expect(readPercentage(store, 'left')).toBeCloseTo(6.25)
    expect(readPercentage(store, 'right')).toBeCloseTo(25)

    store.getState().setActiveEar('right')

    expect(readSummary(store)).toEqual(summary)
  })

  it('recalculates only the edited ear and reflects undo and redo', () => {
    const store = createCompletedStore()
    const right = readSummary(store)?.ears[1]

    store.getState().dispatchAnnotation('left', {
      type: 'update',
      annotation: createEllipse('perforation', 40),
    })

    expect(readPercentage(store, 'left')).toBeCloseTo(25)
    expect(readSummary(store)?.ears[1]).toEqual(right)

    store.getState().dispatchAnnotation('left', { type: 'undo' })
    expect(readPercentage(store, 'left')).toBeCloseTo(6.25)

    store.getState().dispatchAnnotation('left', { type: 'redo' })
    expect(readPercentage(store, 'left')).toBeCloseTo(25)
    expect(readSummary(store)?.ears[1]).toEqual(right)
  })

  it('reflects shared information and independent audiometry without changing otoscopy', () => {
    const store = createCompletedStore()
    const ears = readSummary(store)?.ears
    const original = store.getState().examination.information
    const information = {
      ...original,
      patient: { ...original.patient, initials: 'AB' },
      notes: 'Example examination notes',
    }
    const audiometry = {
      ...createAudiometryInformation(),
      status: 'performed' as const,
      left: { classification: 'conductive' as const, degree: 'moderate' as const },
      right: { classification: 'normal' as const, degree: null },
      notes: 'Example audiometry notes',
    }

    store.getState().setInformation(information)
    store.getState().setAudiometry(audiometry)

    expect(readSummary(store)?.information).toEqual(information)
    expect(readSummary(store)?.audiometry).toEqual(audiometry)
    expect(readSummary(store)?.ears).toEqual(ears)
  })

  it('does not retain previous findings when starting a unilateral examination', () => {
    const store = createCompletedStore()
    const information = store.getState().examination.information

    store.getState().setInformation({ ...information, notes: 'Previous examination' })
    store.getState().setAudiometry({ ...createAudiometryInformation(), notes: 'Previous findings' })
    store.getState().startExamination({ earSide: 'right', image: createImage('new.png') })

    const summary = readSummary(store)

    expect(summary?.earSide).toBe('right')
    expect(summary?.ears.map((ear) => ear.examination.image.file.name)).toEqual(['new.png'])
    expect(summary?.ears[0]?.annotations).toEqual([])
    expect(summary?.ears[0]?.measurement.status).toBe('awaiting-membrane')
    expect(summary?.information.notes).toBe('')
    expect(summary?.audiometry).toEqual(createAudiometryInformation())

    store.getState().resetExamination()
    expect(readSummary(store)).toBeNull()
  })
})
