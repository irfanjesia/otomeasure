import { describe, expect, it } from 'vitest'

import {
  createExaminationSetupData,
  getReadyExaminationSetup,
  getStartableExaminationSetup,
  updateSetupImage,
  updateSetupLoading,
} from './examination-setup'

function createImage(name: string) {
  return {
    file: new File(['image'], name, { type: 'image/png' }),
    width: 600,
    height: 400,
  }
}

describe('examination setup', () => {
  it('defaults to the left ear with no images', () => {
    const setup = createExaminationSetupData()

    expect(setup.earSide).toBe('left')
    expect(getReadyExaminationSetup(setup)).toBeNull()
  })

  it('preserves the opposite image when replacing or removing an image', () => {
    const left = createImage('left.png')
    const right = createImage('right.png')
    const setup = updateSetupImage(
      updateSetupImage(createExaminationSetupData(), 'left', left),
      'right',
      right,
    )
    const replaced = updateSetupImage(setup, 'left', createImage('replacement.png'))
    const removed = updateSetupImage(replaced, 'left', null)

    expect(setup.images.left).toBe(left)
    expect(replaced.images.right).toBe(right)
    expect(removed.images).toEqual({ left: null, right })
  })

  it('requires both images in bilateral mode', () => {
    const left = createImage('left.png')
    const right = createImage('right.png')
    const setup = updateSetupImage(
      { ...createExaminationSetupData(), earSide: 'bilateral' },
      'left',
      left,
    )

    expect(getReadyExaminationSetup(setup)).toBeNull()
    expect(getReadyExaminationSetup(updateSetupImage(setup, 'right', right))).toEqual({
      earSide: 'bilateral',
      images: { left, right },
    })
  })

  it('preserves images when switching sides and returns only the selected image', () => {
    const left = createImage('left.png')
    const right = createImage('right.png')
    const setup = updateSetupImage(
      updateSetupImage(createExaminationSetupData(), 'left', left),
      'right',
      right,
    )

    expect(getReadyExaminationSetup({ ...setup, earSide: 'right' })).toEqual({
      earSide: 'right',
      image: right,
    })
    expect(getReadyExaminationSetup(setup)).toEqual({ earSide: 'left', image: left })
  })

  it('blocks readiness while a required image is loading', () => {
    const left = createImage('left.png')
    const right = createImage('right.png')
    const setup = updateSetupImage(
      updateSetupImage(createExaminationSetupData(), 'left', left),
      'right',
      right,
    )
    const loading = updateSetupLoading(setup, 'right', true)

    expect(loading.loading.left).toBe(false)
    expect(getReadyExaminationSetup(loading)).toEqual({ earSide: 'left', image: left })
    expect(getReadyExaminationSetup({ ...loading, earSide: 'bilateral' })).toBeNull()
    expect(getReadyExaminationSetup({ ...loading, earSide: 'right' })).toBeNull()
  })

  it('starts ready unilateral and bilateral examinations', () => {
    const left = createImage('left.png')
    const right = createImage('right.png')
    const setup = updateSetupImage(
      updateSetupImage(createExaminationSetupData(), 'left', left),
      'right',
      right,
    )

    expect(getStartableExaminationSetup(createExaminationSetupData())).toBeNull()
    expect(getStartableExaminationSetup(setup)).toEqual({ earSide: 'left', image: left })
    expect(getStartableExaminationSetup({ ...setup, earSide: 'right' })).toEqual({
      earSide: 'right',
      image: right,
    })
    expect(getStartableExaminationSetup({ ...setup, earSide: 'bilateral' })).toEqual({
      earSide: 'bilateral',
      images: { left, right },
    })
    expect(getStartableExaminationSetup(updateSetupLoading(setup, 'right', true))).toBeNull()
  })
})
