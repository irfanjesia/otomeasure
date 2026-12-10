import { describe, expect, it } from 'vitest'

import {
  createExaminationInformation,
  formatLocalDate,
  getMaximumPatientAge,
  isValidExaminationDate,
  isValidPatientAge,
  normalizeExaminationInformation,
  normalizePatientInitials,
  validateExaminationInformation,
} from './examination-information'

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

describe('normalizePatientInitials', () => {
  it('normalizes casing and surrounding whitespace', () => {
    expect(normalizePatientInitials('  ab  ')).toBe('AB')
  })

  it('normalizes repeated whitespace', () => {
    expect(normalizePatientInitials('a   b')).toBe('A B')
  })

  it('preserves international characters', () => {
    expect(normalizePatientInitials('éj')).toBe('ÉJ')
  })

  it('supports empty initials', () => {
    expect(normalizePatientInitials('')).toBe('')
  })
})

describe('getMaximumPatientAge', () => {
  it('returns the maximum age for each unit', () => {
    expect(getMaximumPatientAge('years')).toBe(150)
    expect(getMaximumPatientAge('months')).toBe(1800)
  })
})

describe('isValidPatientAge', () => {
  it('accepts unspecified age', () => {
    expect(isValidPatientAge(null, 'years')).toBe(true)
  })

  it('accepts valid ages in years', () => {
    expect(isValidPatientAge(0, 'years')).toBe(true)
    expect(isValidPatientAge(28, 'years')).toBe(true)
    expect(isValidPatientAge(150, 'years')).toBe(true)
  })

  it('accepts valid ages in months', () => {
    expect(isValidPatientAge(6, 'months')).toBe(true)
    expect(isValidPatientAge(1800, 'months')).toBe(true)
  })

  it('rejects negative and excessive ages', () => {
    expect(isValidPatientAge(-1, 'years')).toBe(false)
    expect(isValidPatientAge(151, 'years')).toBe(false)
    expect(isValidPatientAge(1801, 'months')).toBe(false)
  })

  it('rejects fractional and non-finite values', () => {
    expect(isValidPatientAge(1.5, 'years')).toBe(false)
    expect(isValidPatientAge(NaN, 'years')).toBe(false)
    expect(isValidPatientAge(Infinity, 'years')).toBe(false)
  })
})

describe('isValidExaminationDate', () => {
  it('accepts an unspecified date', () => {
    expect(isValidExaminationDate('')).toBe(true)
  })

  it('accepts valid calendar dates', () => {
    expect(isValidExaminationDate('2026-12-09')).toBe(true)
    expect(isValidExaminationDate('2024-02-29')).toBe(true)
  })

  it('rejects invalid calendar dates', () => {
    expect(isValidExaminationDate('2026-02-29')).toBe(false)
    expect(isValidExaminationDate('2026-04-31')).toBe(false)
    expect(isValidExaminationDate('2026-13-01')).toBe(false)
    expect(isValidExaminationDate('0000-01-01')).toBe(false)
  })

  it('rejects unsupported date formats', () => {
    expect(isValidExaminationDate('09/12/2026')).toBe(false)
    expect(isValidExaminationDate('2026-1-1')).toBe(false)
    expect(isValidExaminationDate('invalid')).toBe(false)
  })
})

describe('normalizeExaminationInformation', () => {
  it('normalizes initials and notes without modifying the original', () => {
    const information = createExaminationInformation()

    information.patient.initials = ' ab '
    information.notes = ' Example notes '

    const normalized = normalizeExaminationInformation(information)

    expect(normalized.patient.initials).toBe('AB')
    expect(normalized.notes).toBe('Example notes')

    expect(information.patient.initials).toBe(' ab ')
    expect(information.notes).toBe(' Example notes ')
  })
})

describe('validateExaminationInformation', () => {
  it('accepts default examination information', () => {
    expect(validateExaminationInformation(createExaminationInformation())).toEqual({})
  })

  it('accepts valid patient information', () => {
    const information = createExaminationInformation()

    information.patient.initials = 'AB'
    information.patient.age = 28
    information.patient.sex = 'male'

    expect(validateExaminationInformation(information)).toEqual({})
  })

  it('returns errors for invalid fields', () => {
    const information = createExaminationInformation()

    information.patient.initials = 'A'.repeat(13)
    information.patient.age = -1
    information.examinationDate = '2026-02-30'
    information.notes = 'A'.repeat(1001)

    expect(validateExaminationInformation(information)).toEqual({
      initials: expect.any(String),
      age: expect.any(String),
      examinationDate: expect.any(String),
      notes: expect.any(String),
    })
  })
})
