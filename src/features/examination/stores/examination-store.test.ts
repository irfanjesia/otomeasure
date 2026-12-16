import { describe, expect, it } from 'vitest'

import type { EllipseAnnotation } from '@/features/annotation/types/annotation'

import { createExaminationStore } from './examination-store'

import type { ExaminationImage } from '../types/examination'

function createImage(name: string): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: 100, height: 100 }
}

function createMembrane(id: string): EllipseAnnotation {
  return {
    id,
    target: 'membrane',
    type: 'ellipse',
    center: { x: 50, y: 50 },
    radiusX: 40,
    radiusY: 40,
  }
}

describe('examination store', () => {
  it('initializes the selected ear without populating the opposite ear', () => {
    const store = createExaminationStore()
    const image = createImage('right.png')

    store.getState().startExamination({ earSide: 'right', image })

    expect(store.getState().examinationSide).toBe('right')
    expect(store.getState().activeEar).toBe('right')
    expect(store.getState().examination.ears.right.image).toBe(image)
    expect(store.getState().examination.ears.left.image).toBeNull()
  })

  it('initializes both ears with independent images and starts on the left', () => {
    const store = createExaminationStore()
    const left = createImage('left.png')
    const right = createImage('right.png')

    store.getState().startExamination({ earSide: 'bilateral', images: { left, right } })

    const state = store.getState()

    expect(state.examinationSide).toBe('bilateral')
    expect(state.activeEar).toBe('left')
    expect(state.examination.ears.left.image).toBe(left)
    expect(state.examination.ears.right.image).toBe(right)
    expect(state.annotationHistories.left).not.toBe(state.annotationHistories.right)
    expect(state.examination.ears.left.annotations).not.toBe(
      state.examination.ears.right.annotations,
    )
  })

  it('replaces both ear records and clears previous findings when starting a bilateral examination', () => {
    const store = createExaminationStore()

    store.getState().startExamination({ earSide: 'right', image: createImage('old.png') })
    store.getState().dispatchAnnotation('right', {
      type: 'add',
      annotation: createMembrane('old'),
    })

    const { information } = store.getState().examination
    store.getState().setInformation({
      ...information,
      patient: { ...information.patient, initials: 'AB' },
    })

    const left = createImage('new-left.png')
    const right = createImage('new-right.png')

    store.getState().startExamination({ earSide: 'bilateral', images: { left, right } })

    const state = store.getState()

    expect(state.examination.information.patient.initials).toBe('')
    expect(state.examination.ears.left).toEqual({ image: left, annotations: [] })
    expect(state.examination.ears.right).toEqual({ image: right, annotations: [] })
    expect(state.annotationHistories.right).toEqual({ past: [], present: [], future: [] })
  })

  it('maintains independent annotation histories when switching ears', () => {
    const store = createExaminationStore()
    const left = createMembrane('left')
    const right = createMembrane('right')

    store.getState().startExamination({ earSide: 'left', image: createImage('left.png') })
    store.getState().setEarImage('right', createImage('right.png'))
    store.getState().dispatchAnnotation('left', { type: 'add', annotation: left })
    store.getState().setActiveEar('right')
    store.getState().dispatchAnnotation('right', { type: 'add', annotation: right })
    store.getState().dispatchAnnotation('right', { type: 'undo' })

    expect(store.getState().activeEar).toBe('right')
    expect(store.getState().examination.ears.left.annotations).toEqual([left])
    expect(store.getState().examination.ears.right.annotations).toEqual([])
    expect(store.getState().annotationHistories.left.future).toEqual([])

    store.getState().dispatchAnnotation('right', { type: 'redo' })

    expect(store.getState().examination.ears.right.annotations).toEqual([right])
    expect(store.getState().annotationHistories.right.present).toBe(
      store.getState().examination.ears.right.annotations,
    )
  })

  it('clears only the replaced ear and its history', () => {
    const store = createExaminationStore()
    const image = createImage('left.png')
    const replacement = createImage('replacement.png')

    store.getState().startExamination({ earSide: 'left', image })
    store.getState().setEarImage('right', createImage('right.png'))
    store.getState().dispatchAnnotation('left', { type: 'add', annotation: createMembrane('left') })
    store.getState().dispatchAnnotation('right', {
      type: 'add',
      annotation: createMembrane('right'),
    })

    const previous = store.getState()

    store.getState().setEarImage('left', image)
    expect(store.getState()).toBe(previous)

    store.getState().setEarImage('left', replacement)

    expect(store.getState().examination.ears.left).toEqual({ image: replacement, annotations: [] })
    expect(store.getState().annotationHistories.left).toEqual({ past: [], present: [], future: [] })
    expect(store.getState().examination.ears.right).toBe(previous.examination.ears.right)
    expect(store.getState().annotationHistories.right).toBe(previous.annotationHistories.right)
  })

  it('ignores annotation actions for an ear without an image', () => {
    const store = createExaminationStore()
    const previous = store.getState()

    store.getState().dispatchAnnotation('right', {
      type: 'add',
      annotation: createMembrane('right'),
    })

    expect(store.getState()).toBe(previous)
  })

  it.each(['start', 'reset'] as const)('clears previous patient data on %s', (action) => {
    const store = createExaminationStore()

    store.getState().startExamination({ earSide: 'right', image: createImage('right.png') })
    const { information, audiometry } = store.getState().examination

    store.getState().setInformation({
      ...information,
      patient: { ...information.patient, initials: 'AB' },
    })
    store.getState().setAudiometry({
      ...audiometry,
      status: 'performed',
      notes: 'Previous findings',
    })
    store.getState().dispatchAnnotation('right', {
      type: 'add',
      annotation: createMembrane('right'),
    })

    expect(store.getState().examination.information.patient.initials).toBe('AB')
    expect(store.getState().examination.audiometry.notes).toBe('Previous findings')

    if (action === 'start') {
      store.getState().startExamination({ earSide: 'left', image: createImage('new.png') })
    } else {
      store.getState().resetExamination()
    }

    const state = store.getState()

    expect(state.examinationSide).toBe(action === 'reset' ? null : 'left')
    expect(state.activeEar).toBe('left')
    expect(state.examination.information.patient.initials).toBe('')
    expect(state.examination.audiometry).toEqual(audiometry)
    expect(state.examination.ears.right).toEqual({ image: null, annotations: [] })
    expect(state.examination.ears.left.image === null).toBe(action === 'reset')
    expect(state.annotationHistories).toEqual({
      left: { past: [], present: [], future: [] },
      right: { past: [], present: [], future: [] },
    })
  })

  it('preserves both ear records and histories when shared information changes', () => {
    const store = createExaminationStore()
    store.getState().startExamination({
      earSide: 'bilateral',
      images: { left: createImage('left.png'), right: createImage('right.png') },
    })

    for (const side of ['left', 'right'] as const) {
      store.getState().dispatchAnnotation(side, {
        type: 'add',
        annotation: createMembrane(side),
      })
    }

    const previous = store.getState()
    const { information, audiometry } = previous.examination

    store.getState().setInformation({ ...information, notes: 'New observations' })
    store.getState().setAudiometry({ ...audiometry, notes: 'New hearing observations' })

    const state = store.getState()

    expect(state.examination.ears).toBe(previous.examination.ears)
    expect(state.annotationHistories).toBe(previous.annotationHistories)
    expect(state.examination.information.notes).toBe('New observations')
    expect(state.examination.audiometry.notes).toBe('New hearing observations')
  })

  it('starts a clean session after a completed bilateral examination', () => {
    const previous = createExaminationStore()
    previous.getState().startExamination({
      earSide: 'bilateral',
      images: { left: createImage('left.png'), right: createImage('right.png') },
    })

    for (const side of ['left', 'right'] as const) {
      previous.getState().dispatchAnnotation(side, {
        type: 'add',
        annotation: createMembrane(side),
      })
      previous.getState().dispatchAnnotation(side, { type: 'undo' })
    }

    const { information, audiometry } = previous.getState().examination
    previous.getState().setInformation({
      ...information,
      patient: { initials: 'AB', age: 31, ageUnit: 'years', sex: 'female' },
      notes: 'Previous examination',
    })
    previous.getState().setAudiometry({
      ...audiometry,
      status: 'performed',
      left: { classification: 'mixed', degree: 'moderate' },
      notes: 'Previous audiometry',
    })
    previous.getState().setActiveEar('right')

    // A new ExaminationSession creates a fresh store rather than reusing the old one.
    const next = createExaminationStore()
    const image = createImage('new.png')
    next.getState().startExamination({ earSide: 'left', image })

    const state = next.getState()

    expect(state.activeEar).toBe('left')
    expect(state.examinationSide).toBe('left')
    expect(state.examination.ears).toEqual({
      left: { image, annotations: [] },
      right: { image: null, annotations: [] },
    })
    expect(state.examination.information.patient).toEqual({
      initials: '',
      age: null,
      ageUnit: 'years',
      sex: null,
    })
    expect(state.examination.information.notes).toBe('')
    expect(state.examination.audiometry).toEqual(audiometry)
    expect(state.annotationHistories).toEqual({
      left: { past: [], present: [], future: [] },
      right: { past: [], present: [], future: [] },
    })
    expect(previous.getState().activeEar).toBe('right')
    expect(previous.getState().annotationHistories.right.future).toHaveLength(1)
  })

  it('isolates separate examination store instances', () => {
    const first = createExaminationStore()
    const second = createExaminationStore()

    first.getState().startExamination({ earSide: 'right', image: createImage('right.png') })

    expect(second.getState().activeEar).toBe('left')
    expect(second.getState().examination.ears.right.image).toBeNull()
  })
})
