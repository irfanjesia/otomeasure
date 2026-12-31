import * as ort from 'onnxruntime-web'

const INPUT_SIZE = 1024

const PIXEL_MEAN = [123.675, 116.28, 103.53] as const
const PIXEL_STD = [58.395, 57.12, 57.375] as const

export interface ImageTransform {
  originalWidth: number
  originalHeight: number
  resizedWidth: number
  resizedHeight: number
  inputSize: number
  scale: number
}

export interface PreprocessedImage {
  tensor: ort.Tensor
  transform: ImageTransform
  preprocessingSeconds: number
}

export async function preprocessImage(file: File): Promise<PreprocessedImage> {
  const startedAt = performance.now()

  const bitmap = await createImageBitmap(file)

  try {
    const originalWidth = bitmap.width
    const originalHeight = bitmap.height

    const scale = INPUT_SIZE / Math.max(originalWidth, originalHeight)

    const resizedWidth = Math.max(1, Math.round(originalWidth * scale))
    const resizedHeight = Math.max(1, Math.round(originalHeight * scale))

    const canvas = document.createElement('canvas')

    canvas.width = resizedWidth
    canvas.height = resizedHeight

    const context = canvas.getContext('2d', {
      willReadFrequently: true,
    })

    if (!context) {
      throw new Error('Unable to create image preprocessing context.')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'low'

    context.fillStyle = '#000000'
    context.fillRect(0, 0, resizedWidth, resizedHeight)

    context.drawImage(bitmap, 0, 0, resizedWidth, resizedHeight)

    const { data } = context.getImageData(0, 0, resizedWidth, resizedHeight)

    const channelSize = INPUT_SIZE * INPUT_SIZE
    const input = new Float32Array(3 * channelSize)

    for (let y = 0; y < resizedHeight; y++) {
      for (let x = 0; x < resizedWidth; x++) {
        const sourceIndex = (y * resizedWidth + x) * 4
        const targetIndex = y * INPUT_SIZE + x

        input[targetIndex] = (data[sourceIndex] - PIXEL_MEAN[0]) / PIXEL_STD[0]

        input[channelSize + targetIndex] = (data[sourceIndex + 1] - PIXEL_MEAN[1]) / PIXEL_STD[1]

        input[2 * channelSize + targetIndex] =
          (data[sourceIndex + 2] - PIXEL_MEAN[2]) / PIXEL_STD[2]
      }
    }

    const tensor = new ort.Tensor('float32', input, [1, 3, INPUT_SIZE, INPUT_SIZE])

    return {
      tensor,
      transform: {
        originalWidth,
        originalHeight,
        resizedWidth,
        resizedHeight,
        inputSize: INPUT_SIZE,
        scale,
      },
      preprocessingSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(3)),
    }
  } finally {
    bitmap.close()
  }
}

export function transformImagePoint(x: number, y: number, transform: ImageTransform) {
  return {
    x: x * transform.scale,
    y: y * transform.scale,
  }
}
