import type { AnnotationInputSettings } from '../types/input'

export const DEFAULT_ANNOTATION_INPUT_SETTINGS: Readonly<AnnotationInputSettings> = {
  mode: 'standard',
}

export const ANNOTATION_INPUT_MODE_LABELS = {
  standard: 'Standard',
  'pen-only': 'Pen only',
} as const
