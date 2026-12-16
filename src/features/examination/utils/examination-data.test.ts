import { describe, expect, it } from 'vitest'

import { createBilateralExaminationData, updateEarExaminationData } from './examination-data'

describe('bilateral examination data', () => {
  it('starts with independent empty ear records', () => {
    const examination = createBilateralExaminationData()

    expect(examination.ears.left).toEqual({ image: null, annotations: [] })
    expect(examination.ears.right).toEqual({ image: null, annotations: [] })
    expect(examination.ears.left).not.toBe(examination.ears.right)
    expect(examination.ears.left.annotations).not.toBe(examination.ears.right.annotations)
    expect(examination.audiometry.left).not.toBe(examination.audiometry.right)
  })

  it('updates only the selected ear without mutating the original examination', () => {
    const examination = createBilateralExaminationData()
    const left = { ...examination.ears.left, annotations: [] }
    const updated = updateEarExaminationData(examination, 'left', left)

    expect(updated).not.toBe(examination)
    expect(updated.ears.left).toBe(left)
    expect(updated.ears.right).toBe(examination.ears.right)
    expect(examination.ears.left).not.toBe(left)
  })
})
