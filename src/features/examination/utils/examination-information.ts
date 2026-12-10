import {
  MAX_EXAMINATION_NOTES_LENGTH,
  MAX_PATIENT_AGE_MONTHS,
  MAX_PATIENT_AGE_YEARS,
  MAX_PATIENT_INITIALS_LENGTH,
} from '../constants/examination'

import type { ExaminationInformation, PatientAgeUnit } from '../types/examination'

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function createExaminationInformation(date = new Date()): ExaminationInformation {
  return {
    patient: {
      initials: '',
      age: null,
      ageUnit: 'years',
      sex: null,
    },
    examinationDate: formatLocalDate(date),
    notes: '',
  }
}

export function normalizePatientInitials(initials: string): string {
  return initials.trim().replace(/\s+/g, ' ').toUpperCase()
}

export function getMaximumPatientAge(unit: PatientAgeUnit): number {
  return unit === 'months' ? MAX_PATIENT_AGE_MONTHS : MAX_PATIENT_AGE_YEARS
}

export function isValidPatientAge(age: number | null, unit: PatientAgeUnit): boolean {
  if (age === null) return true

  return Number.isInteger(age) && age >= 0 && age <= getMaximumPatientAge(unit)
}

export function isValidExaminationDate(value: string): boolean {
  if (!value) return true

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    !value.startsWith('0000')
  )
}

export function normalizeExaminationInformation(
  information: ExaminationInformation,
): ExaminationInformation {
  return {
    ...information,
    patient: {
      ...information.patient,
      initials: normalizePatientInitials(information.patient.initials),
    },
    notes: information.notes.trim(),
  }
}

export type ExaminationInformationErrors = Partial<
  Record<'initials' | 'age' | 'examinationDate' | 'notes', string>
>

export function validateExaminationInformation(
  information: ExaminationInformation,
): ExaminationInformationErrors {
  const normalized = normalizeExaminationInformation(information)
  const { patient, examinationDate, notes } = normalized

  const errors: ExaminationInformationErrors = {}

  if (patient.initials.length > MAX_PATIENT_INITIALS_LENGTH) {
    errors.initials = `Patient initials must not exceed ${MAX_PATIENT_INITIALS_LENGTH} characters.`
  }

  if (!isValidPatientAge(patient.age, patient.ageUnit)) {
    const maximumAge = getMaximumPatientAge(patient.ageUnit)

    errors.age = `Enter a whole number between 0 and ${maximumAge} ${patient.ageUnit}.`
  }

  if (!isValidExaminationDate(examinationDate)) {
    errors.examinationDate = 'Enter a valid examination date.'
  }

  if (notes.length > MAX_EXAMINATION_NOTES_LENGTH) {
    errors.notes = `Examination notes must not exceed ${MAX_EXAMINATION_NOTES_LENGTH} characters.`
  }

  return errors
}
