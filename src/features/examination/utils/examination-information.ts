import type { ExaminationInformation } from '../types/examination'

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
