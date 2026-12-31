import type { ImageTransform } from './image-preprocessing'

const MASK_SIZE = 256

export interface ProcessedMask {
  data: Uint8Array
  width: number
  height: number
  positivePixels: number
  postprocessingSeconds: number
}

function resizeLogits(
  source: Float32Array,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
): Float32Array {
  const result = new Float32Array(targetWidth * targetHeight)

  const scaleX = sourceWidth / targetWidth
  const scaleY = sourceHeight / targetHeight

  for (let y = 0; y < targetHeight; y++) {
    const sy = Math.max(0, Math.min(sourceHeight - 1, (y + 0.5) * scaleY - 0.5))

    const y0 = Math.floor(sy)
    const y1 = Math.min(y0 + 1, sourceHeight - 1)
    const wy = sy - y0

    for (let x = 0; x < targetWidth; x++) {
      const sx = Math.max(0, Math.min(sourceWidth - 1, (x + 0.5) * scaleX - 0.5))

      const x0 = Math.floor(sx)
      const x1 = Math.min(x0 + 1, sourceWidth - 1)
      const wx = sx - x0

      const top = source[y0 * sourceWidth + x0] * (1 - wx) + source[y0 * sourceWidth + x1] * wx

      const bottom = source[y1 * sourceWidth + x0] * (1 - wx) + source[y1 * sourceWidth + x1] * wx

      result[y * targetWidth + x] = top * (1 - wy) + bottom * wy
    }
  }

  return result
}

export function postprocessMask(logits: Float32Array, transform: ImageTransform): ProcessedMask {
  const startedAt = performance.now()

  if (logits.length !== MASK_SIZE * MASK_SIZE) {
    throw new Error('Unexpected mask dimensions.')
  }

  if (!logits.every(Number.isFinite)) {
    throw new Error('Mask contains non-finite values.')
  }

  const { inputSize, resizedWidth, resizedHeight, originalWidth, originalHeight } = transform

  const upsampled = resizeLogits(logits, MASK_SIZE, MASK_SIZE, inputSize, inputSize)

  const cropped = new Float32Array(resizedWidth * resizedHeight)

  for (let y = 0; y < resizedHeight; y++) {
    const offset = y * inputSize

    cropped.set(upsampled.subarray(offset, offset + resizedWidth), y * resizedWidth)
  }

  const restored = resizeLogits(cropped, resizedWidth, resizedHeight, originalWidth, originalHeight)

  const data = new Uint8Array(restored.length)

  let positivePixels = 0

  for (let index = 0; index < restored.length; index++) {
    if (restored[index] > 0) {
      data[index] = 1
      positivePixels++
    }
  }

  return {
    data,
    width: originalWidth,
    height: originalHeight,
    positivePixels,
    postprocessingSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(3)),
  }
}
