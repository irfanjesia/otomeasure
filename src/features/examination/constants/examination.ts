import type { EarSide } from '../types/examination'

export const EAR_SIDE_OPTIONS: {
  value: EarSide
  label: string
  description: string
}[] = [
  {
    value: 'left',
    label: 'Left ear',
    description: 'Auris Sinistra (AS)',
  },
  {
    value: 'right',
    label: 'Right ear',
    description: 'Auris Dextra (AD)',
  },
]

export const MAX_IMAGE_SIZE_MB = 20

export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png']

export const ACCEPTED_IMAGE_EXTENSIONS = '.jpg,.jpeg,.png'
