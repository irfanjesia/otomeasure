import { afterEach, describe, expect, it, vi } from 'vitest'

import { createExportFixture } from './__tests__/fixtures'
import { generateAnnotatedImage } from './annotated-image'

function createCanvasFixture() {
  const context = {
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
  }

  const blob = new Blob(['image'], { type: 'image/png' })
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn<() => typeof context | null>().mockReturnValue(context),
    toBlob: vi.fn((callback: BlobCallback) => callback(blob)),
  }

  const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-image')
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      naturalWidth = 500
      naturalHeight = 500
      decode = vi.fn().mockResolvedValue(undefined)
    },
  )
  vi.stubGlobal('document', { createElement: vi.fn().mockReturnValue(canvas) })

  return { canvas, context, blob, revokeObjectURL }
}

describe('generateAnnotatedImage resource cleanup', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('releases the temporary canvas and source URL after successful encoding', async () => {
    const { canvas, blob, revokeObjectURL } = createCanvasFixture()
    const { examination, data } = createExportFixture()

    await expect(generateAnnotatedImage(examination.image.file, data)).resolves.toBe(blob)
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:test-image')
  })

  it('releases the canvas when the rendering context is unavailable', async () => {
    const { canvas, revokeObjectURL } = createCanvasFixture()
    const { examination, data } = createExportFixture()
    canvas.getContext.mockReturnValue(null)

    await expect(generateAnnotatedImage(examination.image.file, data)).rejects.toThrow(
      'Unable to initialize the export canvas.',
    )
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:test-image')
  })

  it('releases the canvas when image encoding fails', async () => {
    const { canvas, revokeObjectURL } = createCanvasFixture()
    const { examination, data } = createExportFixture()
    canvas.toBlob.mockImplementation((callback) => callback(null))

    await expect(generateAnnotatedImage(examination.image.file, data)).rejects.toThrow(
      'Unable to generate the annotated image.',
    )
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:test-image')
  })
})
