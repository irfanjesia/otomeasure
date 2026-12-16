import { describe, expect, it } from 'vitest'

import { calculateMeasurement } from '@/features/annotation/utils/measurement'

import type { EllipseAnnotation } from '@/features/annotation/types/annotation'

import { createExaminationStore } from './examination-store'

import type { EarSide, ExaminationImage } from '../types/examination'

function createImage(name: string, size: number): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: size, height: size }
}

function createEllipse(
  id: string,
  target: EllipseAnnotation['target'],
  center: number,
  radius: number,
): EllipseAnnotation {
  return {
    id,
    target,
    type: 'ellipse',
    center: { x: center, y: center },
    radiusX: radius,
    radiusY: radius,
  }
}

function createBilateralStore() {
  const store = createExaminationStore()

  store.getState().startExamination({
    earSide: 'bilateral',
    images: { left: createImage('left.png', 200), right: createImage('right.png', 400) },
  })

  return store
}

function measureEar(store: ReturnType<typeof createBilateralStore>, side: EarSide) {
  const { annotations, image } = store.getState().examination.ears[side]

  return calculateMeasurement(annotations, image?.width ?? 0, image?.height ?? 0)
}

function addFindings(store: ReturnType<typeof createBilateralStore>, side: EarSide) {
  const center = side === 'left' ? 100 : 200
  const radius = side === 'left' ? 80 : 160
  const perforationRadius = side === 'left' ? 20 : 80

  store.getState().dispatchAnnotation(side, {
    type: 'add',
    annotation: createEllipse('membrane', 'membrane', center, radius),
  })
  store.getState().dispatchAnnotation(side, {
    type: 'add',
    annotation: createEllipse('perforation', 'perforation', center, perforationRadius),
  })
}

describe('bilateral examination findings', () => {
  it('derives different measurements using each ear image and annotations', () => {
    const store = createBilateralStore()

    addFindings(store, 'left')
    expect(measureEar(store, 'right').status).toBe('awaiting-membrane')

    store.getState().setActiveEar('right')
    addFindings(store, 'right')

    const left = measureEar(store, 'left')
    const right = measureEar(store, 'right')

    if (left.status !== 'ready' || right.status !== 'ready') {
      throw new Error('Expected independent valid measurements')
    }

    expect(left.data.perforationPercentage).toBeCloseTo(6.25)
    expect(right.data.perforationPercentage).toBeCloseTo(25)

    store.getState().setActiveEar('left')

    expect(measureEar(store, 'left')).toEqual(left)
    expect(measureEar(store, 'right')).toEqual(right)
  })

  it('updates completion independently when undoing and redoing findings', () => {
    const store = createBilateralStore()

    addFindings(store, 'left')
    addFindings(store, 'right')

    const left = measureEar(store, 'left')
    const right = measureEar(store, 'right')

    store.getState().setActiveEar('right')
    store.getState().dispatchAnnotation('right', { type: 'undo' })

    expect(measureEar(store, 'right').status).toBe('awaiting-perforation')
    expect(measureEar(store, 'left')).toEqual(left)

    store.getState().setActiveEar('left')
    store.getState().setActiveEar('right')
    store.getState().dispatchAnnotation('right', { type: 'redo' })

    expect(measureEar(store, 'right')).toEqual(right)
    expect(measureEar(store, 'left')).toEqual(left)
  })

  it('clears findings for only the ear whose membrane is removed', () => {
    const store = createBilateralStore()

    addFindings(store, 'left')
    addFindings(store, 'right')

    const right = measureEar(store, 'right')

    store.getState().dispatchAnnotation('left', { type: 'remove', id: 'membrane' })

    expect(measureEar(store, 'left').status).toBe('awaiting-membrane')
    expect(store.getState().examination.ears.left.annotations).toEqual([])
    expect(measureEar(store, 'right')).toEqual(right)
  })

  it('keeps invalid findings isolated from the opposite ear', () => {
    const store = createBilateralStore()

    addFindings(store, 'left')
    addFindings(store, 'right')

    const left = measureEar(store, 'left')

    store.getState().dispatchAnnotation('right', {
      type: 'update',
      annotation: createEllipse('perforation', 'perforation', 200, 180),
    })

    expect(measureEar(store, 'right').status).toBe('invalid')
    expect(measureEar(store, 'left')).toEqual(left)

    store.getState().dispatchAnnotation('right', { type: 'undo' })

    expect(measureEar(store, 'right').status).toBe('ready')
  })
})
