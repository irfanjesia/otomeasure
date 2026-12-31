import type { ProcessedMask } from './mask-postprocessing'

export async function renderMaskOverlay(
  canvas: HTMLCanvasElement,
  file: File,
  mask: ProcessedMask,
): Promise<void> {
  const bitmap = await createImageBitmap(file)

  try {
    if (bitmap.width !== mask.width || bitmap.height !== mask.height) {
      throw new Error('Image and mask dimensions do not match.')
    }

    canvas.width = mask.width
    canvas.height = mask.height

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Unable to create mask visualization context.')
    }

    context.drawImage(bitmap, 0, 0)

    const imageData = context.getImageData(0, 0, mask.width, mask.height)

    const pixels = imageData.data
    const opacity = 0.4

    const red = 7
    const green = 86
    const blue = 157

    for (let index = 0; index < mask.data.length; index++) {
      if (mask.data[index] === 0) continue

      const offset = index * 4

      pixels[offset] = pixels[offset] * (1 - opacity) + red * opacity

      pixels[offset + 1] = pixels[offset + 1] * (1 - opacity) + green * opacity

      pixels[offset + 2] = pixels[offset + 2] * (1 - opacity) + blue * opacity
    }

    context.putImageData(imageData, 0, 0)

    canvas.hidden = false
  } finally {
    bitmap.close()
  }
}
