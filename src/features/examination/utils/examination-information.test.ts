import { describe, expect, it } from 'vitest'

import { createExaminationInformation, formatLocalDate } from './examination-information'

describe('formatLocalDate', () => {
  it('formats a date using the local calendar date', () => {
    const date = new Date(2026, 11, 9, 0, 15)

    expect(formatLocalDate(date)).toBe('2026-12-09')
  })

  it('pads single-digit months and days', () => {
    const date = new Date(2026, 0, 5)

    expect(formatLocalDate(date)).toBe('2026-01-05')
  })
})

describe('createExaminationInformation', () => {
  it('creates empty optional patient information', () => {
    const date = new Date(2026, 11, 9)

    expect(createExaminationInformation(date)).toEqual({
      patient: {
        initials: '',
        age: null,
        ageUnit: 'years',
        sex: null,
      },
      examinationDate: '2026-12-09',
      notes: '',
    })
  })

  it('creates independent examination information objects', () => {
    const first = createExaminationInformation()
    const second = createExaminationInformation()

    first.patient.initials = 'AB'
    first.notes = 'Example notes'

    expect(second.patient.initials).toBe('')
    expect(second.notes).toBe('')
    expect(first.patient).not.toBe(second.patient)
  })
})
