import { describe, expect, it } from 'vitest'

import {
  createAudiometryInformation,
  normalizeAudiometryInformation,
  updateAudiometryStatus,
  updateHearingClassification,
  validateAudiometryInformation,
} from '@/features/audiometry/utils/audiometry'

import { createExaminationStore } from './examination-store'

import type { ExaminationImage } from '../types/examination'

function createImage(name: string): ExaminationImage {
  return { file: new File(['image'], name, { type: 'image/png' }), width: 200, height: 200 }
}

function createBilateralStore() {
  const store = createExaminationStore()

  store.getState().startExamination({
    earSide: 'bilateral',
    images: { left: createImage('left.png'), right: createImage('right.png') },
  })

  return store
}

function createFindings() {
  return {
    ...createAudiometryInformation(),
    status: 'performed' as const,
    left: { classification: 'conductive' as const, degree: 'moderate' as const },
    right: { classification: 'sensorineural' as const, degree: 'mild' as const },
    notes: 'Example findings',
  }
}

describe('bilateral audiometry session', () => {
  it('preserves both findings when the active otoscopy ear changes', () => {
    const store = createBilateralStore()
    const findings = createFindings()

    store.getState().setAudiometry(findings)
    store.getState().setActiveEar('right')

    const state = store.getState()

    expect(state.examinationSide).toBe('bilateral')
    expect(state.examination.audiometry).toEqual(findings)
    expect(validateAudiometryInformation(state.examination.audiometry, 'bilateral')).toEqual({})
    expect(normalizeAudiometryInformation(state.examination.audiometry, 'bilateral')).toEqual(
      findings,
    )
  })

  it('clears only the edited ear degree when its classification changes', () => {
    const store = createBilateralStore()
    const findings = createFindings()

    store.getState().setAudiometry(findings)
    store.getState().setAudiometry({
      ...store.getState().examination.audiometry,
      left: updateHearingClassification(findings.left, 'normal'),
    })

    const result = store.getState().examination.audiometry

    expect(result.left).toEqual({ classification: 'normal', degree: null })
    expect(result.right).toEqual(findings.right)
    expect(result.notes).toBe(findings.notes)
    expect(validateAudiometryInformation(result, 'bilateral')).toEqual({})
  })

  it('clears both ear findings when audiometry is no longer performed', () => {
    const store = createBilateralStore()
    const findings = createFindings()

    store.getState().setAudiometry(findings)
    store
      .getState()
      .setAudiometry(updateAudiometryStatus(store.getState().examination.audiometry, 'unavailable'))

    const result = store.getState().examination.audiometry

    expect(result).toEqual({
      ...createAudiometryInformation(),
      status: 'unavailable',
      notes: findings.notes,
    })
    expect(validateAudiometryInformation(result, 'bilateral')).toEqual({})
  })

  it('clears previous hearing findings when starting a new examination', () => {
    const store = createBilateralStore()

    store.getState().setAudiometry(createFindings())
    store.getState().startExamination({ earSide: 'right', image: createImage('new.png') })

    expect(store.getState().examination.audiometry).toEqual(createAudiometryInformation())
    expect(store.getState().examinationSide).toBe('right')
  })
})
