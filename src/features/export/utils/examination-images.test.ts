import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createCombinedExportFixture } from './__tests__/fixtures'
import { generateAnnotatedImage } from './annotated-image'
import { generateExaminationImages } from './examination-images'

import type { BilateralExaminationExportData } from '../types/export'

vi.mock('./annotated-image', () => ({ generateAnnotatedImage: vi.fn() }))

const render = vi.mocked(generateAnnotatedImage)

function createFixture() {
  const left = createCombinedExportFixture('same.png')
  const right = createCombinedExportFixture('same.png')
  const data: BilateralExaminationExportData = {
    earSide: 'bilateral',
    exportedAt: left.data.exportedAt,
    information: left.data.information,
    audiometry: left.data.audiometry,
    ears: [left.data, { ...right.data, earSide: 'right' }],
  }

  return { data, files: { left: left.examination.image.file, right: right.examination.image.file } }
}

describe('generateExaminationImages', () => {
  beforeEach(() => {
    render.mockReset()
  })

  it('uses the same renderer for either unilateral ear', async () => {
    const { data, files } = createFixture()
    const blob = new Blob([], { type: 'image/png' })

    render.mockResolvedValue(blob)

    for (const ear of data.ears) {
      expect(await generateExaminationImages(ear, files)).toEqual([{ earSide: ear.earSide, blob }])
      expect(render).toHaveBeenLastCalledWith(files[ear.earSide], ear)
    }
  })

  it('keeps bilateral files and annotations associated by ear even with identical names', async () => {
    const { data, files } = createFixture()
    const left = new Blob(['left'], { type: 'image/png' })
    const right = new Blob(['right'], { type: 'image/png' })

    render.mockResolvedValueOnce(left).mockResolvedValueOnce(right)

    expect(await generateExaminationImages(data, files)).toEqual([
      { earSide: 'left', blob: left },
      { earSide: 'right', blob: right },
    ])
    expect(render).toHaveBeenNthCalledWith(1, files.left, data.ears[0])
    expect(render).toHaveBeenNthCalledWith(2, files.right, data.ears[1])
  })

  it('rejects a missing or mismatched source before rendering any images', async () => {
    const { data, files } = createFixture()

    await expect(generateExaminationImages(data, { left: files.left })).rejects.toThrow('right ear')
    await expect(
      generateExaminationImages(data, { ...files, right: new File([], 'wrong.png') }),
    ).rejects.toThrow('right ear')
    expect(render).not.toHaveBeenCalled()
  })

  it('rejects the entire operation if rendering either ear fails', async () => {
    const { data, files } = createFixture()

    render.mockResolvedValueOnce(new Blob()).mockRejectedValueOnce(new Error('Render failed'))

    await expect(generateExaminationImages(data, files)).rejects.toThrow('Render failed')
  })
})
