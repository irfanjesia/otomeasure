import { describe, expect, it } from 'vitest'

import { getOriginalExaminationImage } from '../utils/examination-image'
import {
  createExaminationSetupData,
  getStartableExaminationSetup,
  updateSetupImage,
  updateSetupLoading,
} from '../utils/examination-setup'
import { createExaminationStore } from './examination-store'

import type { ExaminationImage, ImageCrop } from '../types/examination'
import type { ExaminationSetupData } from '../utils/examination-setup'

function createImage(name: string): ExaminationImage {
  return {
    file: new File(['original'], name, { type: 'image/jpeg' }),
    width: 600,
    height: 400,
  }
}

function createPreparedImage(original: ExaminationImage, crop: ImageCrop): ExaminationImage {
  const name = original.file.name.replace(/\.[^.]+$/, '')

  return {
    file: new File(['cropped'], `${name}-cropped.png`, { type: 'image/png' }),
    width: crop.width,
    height: crop.height,
    preparation: { original, crop },
  }
}

function startSession(setup: ExaminationSetupData) {
  const ready = getStartableExaminationSetup(setup)

  if (!ready) throw new Error('Expected the examination setup to be ready.')

  const store = createExaminationStore()
  store.getState().startExamination(ready)

  return store
}

function createBilateralSetup() {
  const leftOriginal = createImage('left.jpg')
  const rightOriginal = createImage('right.jpg')
  const left = createPreparedImage(leftOriginal, { x: 50, y: 40, width: 300, height: 200 })
  const right = createPreparedImage(rightOriginal, { x: 100, y: 20, width: 400, height: 350 })
  const setup = updateSetupImage(
    updateSetupImage({ ...createExaminationSetupData(), earSide: 'bilateral' }, 'left', left),
    'right',
    right,
  )

  return { setup, left, right, leftOriginal, rightOriginal }
}

describe('image preparation examination workflow', () => {
  it.each(['left', 'right'] as const)(
    'starts a unilateral %s-ear session with the prepared image',
    (side) => {
      const original = createImage(`${side}.jpg`)
      const prepared = createPreparedImage(original, { x: 80, y: 30, width: 400, height: 300 })
      const setup = updateSetupImage(
        { ...createExaminationSetupData(), earSide: side },
        side,
        prepared,
      )
      const store = startSession(setup)
      const state = store.getState()
      const activeImage = state.examination.ears[side].image

      expect(state.activeEar).toBe(side)
      expect(state.examinationSide).toBe(side)
      expect(activeImage).toBe(prepared)
      expect(activeImage?.file).toBe(prepared.file)
      expect(activeImage?.width).toBe(400)
      expect(activeImage?.height).toBe(300)
      expect(activeImage?.preparation?.original).toBe(original)
      expect(state.examination.ears[side === 'left' ? 'right' : 'left'].image).toBeNull()
    },
  )

  it('passes different prepared images into a bilateral session without mixing ear state', () => {
    const { setup, left, right, leftOriginal, rightOriginal } = createBilateralSetup()
    const store = startSession(setup)

    expect(store.getState().examination.ears.left.image).toBe(left)
    expect(store.getState().examination.ears.right.image).toBe(right)
    expect(store.getState().examination.ears.left.image?.preparation?.original).toBe(leftOriginal)
    expect(store.getState().examination.ears.right.image?.preparation?.original).toBe(rightOriginal)

    store.getState().setActiveEar('right')

    expect(store.getState().activeEar).toBe('right')
    expect(store.getState().examination.ears.right.image?.width).toBe(400)
    expect(store.getState().examination.ears.left.image?.width).toBe(300)
  })

  it('restores only the selected ear before starting a new session', () => {
    const { setup, left, right, leftOriginal } = createBilateralSetup()
    const restored = updateSetupImage(setup, 'left', getOriginalExaminationImage(left))
    const store = startSession(restored)

    expect(store.getState().examination.ears.left.image).toBe(leftOriginal)
    expect(store.getState().examination.ears.left.image?.width).toBe(600)
    expect(store.getState().examination.ears.left.image?.preparation).toBeUndefined()
    expect(store.getState().examination.ears.right.image).toBe(right)
    expect(setup.images.left).toBe(left)
  })

  it('discards crop metadata when a cropped image is replaced', () => {
    const { setup, left, right } = createBilateralSetup()
    const replacement = createImage('replacement.jpg')
    const replaced = updateSetupImage(setup, 'left', replacement)
    const store = startSession(replaced)

    expect(store.getState().examination.ears.left.image).toBe(replacement)
    expect(store.getState().examination.ears.left.image?.preparation).toBeUndefined()
    expect(store.getState().examination.ears.right.image).toBe(right)
    expect(setup.images.left).toBe(left)
  })

  it('requires a new image after removing a cropped image in bilateral mode', () => {
    const { setup, right } = createBilateralSetup()
    const removed = updateSetupImage(setup, 'left', null)

    expect(removed.images.left).toBeNull()
    expect(removed.images.right).toBe(right)
    expect(getStartableExaminationSetup(removed)).toBeNull()
    expect(getStartableExaminationSetup({ ...removed, earSide: 'right' })).toEqual({
      earSide: 'right',
      image: right,
    })
  })

  it('blocks examination start while another image is being processed', () => {
    const { setup } = createBilateralSetup()
    const loading = updateSetupLoading(setup, 'right', true)

    expect(getStartableExaminationSetup(loading)).toBeNull()
    expect(getStartableExaminationSetup({ ...loading, earSide: 'left' })).toBeNull()
    expect(getStartableExaminationSetup(updateSetupLoading(loading, 'right', false))).not.toBeNull()
  })

  it('does not retain prepared images when the examination session is reset', () => {
    const { setup } = createBilateralSetup()
    const store = startSession(setup)

    store.getState().resetExamination()

    expect(store.getState().examination.ears.left.image).toBeNull()
    expect(store.getState().examination.ears.right.image).toBeNull()

    const newSetup = createExaminationSetupData()

    expect(newSetup.images).toEqual({ left: null, right: null })
  })
})
