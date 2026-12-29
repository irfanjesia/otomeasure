import { getOriginalExaminationImage } from './examination-image'

import type { ExaminationImage, ImageCrop } from '../types/examination'

type ImageRectangle = Pick<DOMRectReadOnly, 'x' | 'y' | 'width' | 'height'>

export function normalizeImageCrop(
  crop: ImageRectangle,
  imageWidth: number,
  imageHeight: number,
): ImageCrop | null {
  const { x, y, width, height } = crop
  const right = x + width
  const bottom = y + height

  if (
    !Number.isSafeInteger(imageWidth) ||
    !Number.isSafeInteger(imageHeight) ||
    imageWidth <= 0 ||
    imageHeight <= 0 ||
    ![x, y, width, height, right, bottom].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  ) {
    return null
  }

  const left = Math.max(0, x)
  const top = Math.max(0, y)
  const clippedRight = Math.min(imageWidth, right)
  const clippedBottom = Math.min(imageHeight, bottom)

  if (clippedRight <= left || clippedBottom <= top) return null

  const pixelX = Math.floor(left)
  const pixelY = Math.floor(top)

  return {
    x: pixelX,
    y: pixelY,
    width: Math.ceil(clippedRight) - pixelX,
    height: Math.ceil(clippedBottom) - pixelY,
  }
}

export function getImageCropFromDisplay(
  selection: ImageRectangle,
  imageBounds: ImageRectangle,
  imageWidth: number,
  imageHeight: number,
): ImageCrop | null {
  const { x, y, width, height } = imageBounds

  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    return null
  }

  return normalizeImageCrop(
    {
      x: ((selection.x - x) / width) * imageWidth,
      y: ((selection.y - y) / height) * imageHeight,
      width: (selection.width / width) * imageWidth,
      height: (selection.height / height) * imageHeight,
    },
    imageWidth,
    imageHeight,
  )
}

function isSameCrop(first: ImageCrop, second: ImageCrop): boolean {
  return (
    first.x === second.x &&
    first.y === second.y &&
    first.width === second.width &&
    first.height === second.height
  )
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob || blob.size === 0 || blob.type !== 'image/png') {
        reject(new Error('Unable to generate the cropped image.'))
        return
      }

      resolve(blob)
    }, 'image/png')
  })
}

export async function cropExaminationImage(
  image: ExaminationImage,
  selection: ImageRectangle,
): Promise<ExaminationImage> {
  const original = getOriginalExaminationImage(image)
  const crop = normalizeImageCrop(selection, original.width, original.height)

  if (!crop) {
    throw new Error('Select a valid crop region within the image.')
  }

  if (isSameCrop(crop, { x: 0, y: 0, width: original.width, height: original.height })) {
    return original
  }

  if (image.preparation && isSameCrop(crop, image.preparation.crop)) {
    return image
  }

  const sourceUrl = URL.createObjectURL(original.file)

  try {
    const source = new Image()

    source.src = sourceUrl
    await source.decode()

    if (source.naturalWidth !== original.width || source.naturalHeight !== original.height) {
      throw new Error('The original image dimensions do not match the examination data.')
    }

    const canvas = document.createElement('canvas')

    try {
      canvas.width = crop.width
      canvas.height = crop.height

      const context = canvas.getContext('2d')

      if (!context) {
        throw new Error('Unable to initialize the crop canvas.')
      }

      context.drawImage(
        source,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height,
      )

      const blob = await canvasToPng(canvas)
      const name = original.file.name.replace(/\.[^.]+$/, '')

      return {
        file: new File([blob], `${name}-cropped.png`, { type: 'image/png' }),
        width: crop.width,
        height: crop.height,
        preparation: { original, crop },
      }
    } finally {
      canvas.width = 0
      canvas.height = 0
    }
  } finally {
    URL.revokeObjectURL(sourceUrl)
  }
}
