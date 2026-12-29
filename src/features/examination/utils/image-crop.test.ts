import { afterEach, describe, expect, it, vi } from 'vitest'

import { getOriginalExaminationImage } from './examination-image'
import {
  createExaminationSetupData,
  getStartableExaminationSetup,
  updateSetupImage,
} from './examination-setup'
import { cropExaminationImage, getImageCropFromDisplay, normalizeImageCrop } from './image-crop'

import type { ExaminationImage, ImageCrop } from '../types/examination'

function createImage(name = 'ear.jpg'): ExaminationImage {
  return { file: new File(['source'], name, { type: 'image/jpeg' }), width: 600, height: 400 }
}

function createCropFixture() {
  const context = { drawImage: vi.fn() }
  const blob = new Blob(['cropped'], { type: 'image/png' })
  const decode = vi.fn().mockResolvedValue(undefined)
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn<() => typeof context | null>().mockReturnValue(context),
    toBlob: vi.fn((callback: BlobCallback) => callback(blob)),
  }
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:original')
  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  const createElement = vi.fn().mockReturnValue(canvas)

  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = 600
      naturalHeight = 400
      decode = decode
    },
  )
  vi.stubGlobal('document', { createElement })

  return { canvas, context, decode, createObjectURL, revokeObjectURL, createElement }
}

const crop: ImageCrop = { x: 50, y: 40, width: 300, height: 200 }
const fullImage: ImageCrop = { x: 0, y: 0, width: 600, height: 400 }

describe('normalizeImageCrop', () => {
  it('preserves an integer crop contained within the image', () => {
    expect(normalizeImageCrop(crop, 600, 400)).toEqual(crop)
  })

  it('rounds fractional bounds outward to cover the selected pixels', () => {
    expect(normalizeImageCrop({ x: 10.4, y: 20.8, width: 50.2, height: 30.3 }, 600, 400)).toEqual({
      x: 10,
      y: 20,
      width: 51,
      height: 32,
    })
  })

  it('clips a selection to the original image before rounding', () => {
    expect(normalizeImageCrop({ x: -5.5, y: 390.2, width: 25.8, height: 30 }, 600, 400)).toEqual({
      x: 0,
      y: 390,
      width: 21,
      height: 10,
    })
    expect(normalizeImageCrop({ x: -10, y: -10, width: 700, height: 500 }, 600, 400)).toEqual(
      fullImage,
    )
  })

  it.each([
    { ...crop, width: 0 },
    { ...crop, height: -1 },
    { ...crop, x: Infinity },
    { ...crop, y: NaN },
    { ...crop, x: 600 },
    { x: -100, y: 0, width: 50, height: 20 },
    { x: 0, y: 400, width: 50, height: 20 },
  ])('rejects an invalid or non-intersecting selection: %j', (selection) => {
    expect(normalizeImageCrop(selection, 600, 400)).toBeNull()
  })

  it.each([0, -1, NaN, Infinity, 10.5])('rejects an invalid source dimension: %s', (size) => {
    expect(normalizeImageCrop(crop, size, 400)).toBeNull()
    expect(normalizeImageCrop(crop, 600, size)).toBeNull()
  })
})

describe('getImageCropFromDisplay', () => {
  const imageBounds = { x: 40, y: 60, width: 300, height: 200 }

  it('maps a selection using the displayed image offset and scale', () => {
    const selection = { x: 65, y: 80, width: 150, height: 100 }

    expect(getImageCropFromDisplay(selection, imageBounds, 600, 400)).toEqual(crop)
  })

  it('clips a selection extending into the area around the displayed image', () => {
    const selection = { x: 20, y: 40, width: 120, height: 120 }

    expect(getImageCropFromDisplay(selection, imageBounds, 600, 400)).toEqual({
      x: 0,
      y: 0,
      width: 200,
      height: 200,
    })
  })

  it('rejects a selection entirely outside the displayed image', () => {
    expect(
      getImageCropFromDisplay({ x: 0, y: 0, width: 20, height: 20 }, imageBounds, 600, 400),
    ).toBeNull()
  })

  it('rejects invalid displayed bounds', () => {
    expect(getImageCropFromDisplay(crop, { ...imageBounds, width: 0 }, 600, 400)).toBeNull()
    expect(getImageCropFromDisplay(crop, { ...imageBounds, x: NaN }, 600, 400)).toBeNull()
  })
})

describe('cropExaminationImage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('uses native source pixels and retains the original file and dimensions', async () => {
    const { canvas, context, createObjectURL, revokeObjectURL } = createCropFixture()
    const original = createImage()

    const prepared = await cropExaminationImage(original, crop)

    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(original.file)
    expect(context.drawImage).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      50,
      40,
      300,
      200,
      0,
      0,
      300,
      200,
    )
    expect(prepared.file.name).toBe('ear-cropped.png')
    expect(prepared.file.type).toBe('image/png')
    expect(prepared.width).toBe(300)
    expect(prepared.height).toBe(200)
    expect(prepared.preparation).toEqual({ original, crop })
    expect(getOriginalExaminationImage(prepared)).toBe(original)
    expect(original.preparation).toBeUndefined()
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:original')
  })

  it('uses the original file when applying a different crop', async () => {
    const { createObjectURL } = createCropFixture()
    const original = createImage()
    const first = await cropExaminationImage(original, crop)
    const nextCrop = { x: 20, y: 30, width: 100, height: 80 }
    const second = await cropExaminationImage(first, nextCrop)

    expect(createObjectURL).toHaveBeenCalledTimes(2)
    expect(createObjectURL).toHaveBeenNthCalledWith(2, original.file)
    expect(second.preparation).toEqual({ original, crop: nextCrop })
    expect(first.preparation?.crop).toEqual(crop)
  })

  it('avoids encoding when restoring the original or repeating an identical crop', async () => {
    const { createObjectURL } = createCropFixture()
    const original = createImage()

    expect(getOriginalExaminationImage(original)).toBe(original)
    await expect(cropExaminationImage(original, fullImage)).resolves.toBe(original)

    const prepared = await cropExaminationImage(original, crop)

    await expect(cropExaminationImage(prepared, crop)).resolves.toBe(prepared)
    await expect(cropExaminationImage(prepared, fullImage)).resolves.toBe(original)
    expect(createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('keeps preparation state independent in bilateral examination setup', async () => {
    createCropFixture()
    const left = createImage('left.jpg')
    const right = createImage('right.jpg')
    const setup = updateSetupImage(
      updateSetupImage({ ...createExaminationSetupData(), earSide: 'bilateral' }, 'left', left),
      'right',
      right,
    )
    const preparedLeft = await cropExaminationImage(left, crop)
    const preparedRight = await cropExaminationImage(right, { ...crop, width: 200 })
    const preparedSetup = updateSetupImage(
      updateSetupImage(setup, 'left', preparedLeft),
      'right',
      preparedRight,
    )

    expect(getStartableExaminationSetup(preparedSetup)).toEqual({
      earSide: 'bilateral',
      images: { left: preparedLeft, right: preparedRight },
    })

    const restored = updateSetupImage(
      preparedSetup,
      'left',
      getOriginalExaminationImage(preparedLeft),
    )

    expect(restored.images.left).toBe(left)
    expect(restored.images.right).toBe(preparedRight)
    expect(getOriginalExaminationImage(preparedRight)).toBe(right)
    expect(setup.images).toEqual({ left, right })
  })

  it('rejects invalid selections before decoding the image', async () => {
    const { createObjectURL } = createCropFixture()

    await expect(cropExaminationImage(createImage(), { ...crop, width: 0 })).rejects.toThrow(
      'Select a valid crop region within the image.',
    )
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  it('releases the source URL when decoding fails', async () => {
    const { decode, createElement, revokeObjectURL } = createCropFixture()
    decode.mockRejectedValue(new Error('Decode failed'))

    await expect(cropExaminationImage(createImage(), crop)).rejects.toThrow('Decode failed')
    expect(createElement).not.toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:original')
  })

  it('rejects a decoded image with unexpected dimensions', async () => {
    const { createElement, revokeObjectURL } = createCropFixture()

    await expect(cropExaminationImage({ ...createImage(), width: 640 }, crop)).rejects.toThrow(
      'The original image dimensions do not match the examination data.',
    )
    expect(createElement).not.toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:original')
  })

  it('releases the canvas and source URL when the rendering context is unavailable', async () => {
    const { canvas, revokeObjectURL } = createCropFixture()
    canvas.getContext.mockReturnValue(null)

    await expect(cropExaminationImage(createImage(), crop)).rejects.toThrow(
      'Unable to initialize the crop canvas.',
    )
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:original')
  })

  it.each([null, new Blob([], { type: 'image/png' }), new Blob(['data'], { type: 'image/jpeg' })])(
    'releases the canvas and source URL when encoding fails',
    async (blob) => {
      const { canvas, revokeObjectURL } = createCropFixture()
      canvas.toBlob.mockImplementation((callback) => callback(blob))

      await expect(cropExaminationImage(createImage(), crop)).rejects.toThrow(
        'Unable to generate the cropped image.',
      )
      expect(canvas.width).toBe(0)
      expect(canvas.height).toBe(0)
      expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:original')
    },
  )
})
