import { describe, expect, it } from 'vitest'

import { MAX_IMAGE_SIZE_BYTES } from '../constants/examination'
import { validateExaminationImageFile } from './examination-image'

describe('validateExaminationImageFile', () => {
  it('accepts JPEG and PNG files', () => {
    const jpeg = new File(['image'], 'ear.jpg', { type: 'image/jpeg' })
    const png = new File(['image'], 'ear.png', { type: 'image/png' })

    expect(validateExaminationImageFile(jpeg)).toBeNull()
    expect(validateExaminationImageFile(png)).toBeNull()
  })

  it('rejects unsupported image types', () => {
    const file = new File(['image'], 'ear.webp', { type: 'image/webp' })

    expect(validateExaminationImageFile(file)).toBe('Please select a JPG, JPEG, or PNG image.')
  })

  it('rejects empty files', () => {
    const file = new File([], 'ear.png', { type: 'image/png' })

    expect(validateExaminationImageFile(file)).toBe('The selected image is empty.')
  })

  it('rejects files above the size limit', () => {
    const file = new File([new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1)], 'ear.png', {
      type: 'image/png',
    })

    expect(validateExaminationImageFile(file)).toBe('Image size must not exceed 20 MB.')
  })
})
