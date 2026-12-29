import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_MB,
} from '../constants/examination'

import type { ExaminationImage, ExaminationImageSource } from '../types/examination'

export function getOriginalExaminationImage(image: ExaminationImage): ExaminationImageSource {
  return image.preparation?.original ?? image
}

export function validateExaminationImageFile(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return 'Please select a JPG, JPEG, or PNG image.'
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return `Image size must not exceed ${MAX_IMAGE_SIZE_MB} MB.`
  }

  if (file.size === 0) {
    return 'The selected image is empty.'
  }

  return null
}

export async function getImageDimensions(file: File) {
  const url = URL.createObjectURL(file)

  try {
    const image = new Image()

    image.src = url
    await image.decode()

    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
