import type {
  ExaminationSide,
  ExaminationStep,
  PatientAgeUnit,
  PatientSex,
} from '../types/examination'

export const EAR_SIDE_OPTIONS: {
  value: ExaminationSide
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
  {
    value: 'bilateral',
    label: 'Bilateral',
    description: 'Auris Utraque (AU)',
  },
]

export const MAX_IMAGE_SIZE_MB = 20

export const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png']

export const ACCEPTED_IMAGE_EXTENSIONS = '.jpg,.jpeg,.png'

interface ExaminationStepDefinition {
  id: ExaminationStep
  label: string
}

export const EXAMINATION_STEPS = [
  {
    id: 'setup',
    label: 'Setup',
  },
  {
    id: 'otoscopy',
    label: 'Otoscopy',
  },
  {
    id: 'audiometry',
    label: 'Audiometry',
  },
  {
    id: 'summary',
    label: 'Summary',
  },
] as const satisfies readonly ExaminationStepDefinition[]

export const PATIENT_SEX_OPTIONS: {
  value: PatientSex
  label: string
}[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'unknown', label: 'Unknown' },
]

export const PATIENT_AGE_UNIT_OPTIONS: {
  value: PatientAgeUnit
  label: string
}[] = [
  { value: 'years', label: 'Years' },
  { value: 'months', label: 'Months' },
]

export const MAX_PATIENT_INITIALS_LENGTH = 12

export const MAX_EXAMINATION_NOTES_LENGTH = 1000

export const MAX_PATIENT_AGE_YEARS = 150

export const MAX_PATIENT_AGE_MONTHS = 1800
