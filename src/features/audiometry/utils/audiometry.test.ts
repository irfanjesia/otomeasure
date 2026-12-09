import { describe, expect, it } from 'vitest'

import {
  createAudiometryInformation,
  createEarAudiometryResult,
  hasHearingLoss,
  normalizeAudiometryInformation,
  normalizeEarAudiometryResult,
  updateAudiometryStatus,
  updateHearingClassification,
  validateAudiometryInformation,
} from './audiometry'

describe('createEarAudiometryResult', () => {
  it('creates an empty ear result', () => {
    expect(createEarAudiometryResult()).toEqual({
      classification: null,
      degree: null,
    })
  })
})

describe('createAudiometryInformation', () => {
  it('creates default audiometry information', () => {
    expect(createAudiometryInformation()).toEqual({
      status: 'not-recorded',
      left: {
        classification: null,
        degree: null,
      },
      right: {
        classification: null,
        degree: null,
      },
      notes: '',
    })
  })

  it('creates independent ear results', () => {
    const information = createAudiometryInformation()

    information.left.classification = 'normal'

    expect(information.right.classification).toBeNull()
    expect(information.left).not.toBe(information.right)
  })

  it('creates independent information objects', () => {
    const first = createAudiometryInformation()
    const second = createAudiometryInformation()

    first.left.classification = 'conductive'
    first.notes = 'Example notes'

    expect(second.left.classification).toBeNull()
    expect(second.notes).toBe('')
  })
})

describe('hasHearingLoss', () => {
  it('returns false for unspecified and normal classifications', () => {
    expect(hasHearingLoss(null)).toBe(false)
    expect(hasHearingLoss('normal')).toBe(false)
  })

  it('returns true for hearing loss classifications', () => {
    expect(hasHearingLoss('conductive')).toBe(true)
    expect(hasHearingLoss('sensorineural')).toBe(true)
    expect(hasHearingLoss('mixed')).toBe(true)
  })
})

describe('updateHearingClassification', () => {
  it('clears degree when changing to normal hearing', () => {
    expect(
      updateHearingClassification(
        {
          classification: 'conductive',
          degree: 'moderate',
        },
        'normal',
      ),
    ).toEqual({
      classification: 'normal',
      degree: null,
    })
  })

  it('clears degree when removing the classification', () => {
    expect(
      updateHearingClassification(
        {
          classification: 'conductive',
          degree: 'moderate',
        },
        null,
      ),
    ).toEqual({
      classification: null,
      degree: null,
    })
  })

  it('clears degree when changing hearing loss classification', () => {
    expect(
      updateHearingClassification(
        {
          classification: 'conductive',
          degree: 'moderate',
        },
        'sensorineural',
      ),
    ).toEqual({
      classification: 'sensorineural',
      degree: null,
    })
  })

  it('preserves degree when the classification is unchanged', () => {
    expect(
      updateHearingClassification(
        {
          classification: 'conductive',
          degree: 'moderate',
        },
        'conductive',
      ),
    ).toEqual({
      classification: 'conductive',
      degree: 'moderate',
    })
  })
})

describe('updateAudiometryStatus', () => {
  it('allows audiometry to be marked as performed', () => {
    const information = createAudiometryInformation()

    expect(updateAudiometryStatus(information, 'performed')).toEqual({
      ...information,
      status: 'performed',
    })
  })

  it('clears findings when audiometry is not performed', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'conductive'
    information.left.degree = 'moderate'
    information.right.classification = 'normal'
    information.notes = 'Example notes'

    const updated = updateAudiometryStatus(information, 'not-performed')

    expect(updated.status).toBe('not-performed')
    expect(updated.left).toEqual(createEarAudiometryResult())
    expect(updated.right).toEqual(createEarAudiometryResult())
    expect(updated.notes).toBe('Example notes')

    expect(information.left.classification).toBe('conductive')
  })

  it('clears findings when results are unavailable', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'

    const updated = updateAudiometryStatus(information, 'unavailable')

    expect(updated.status).toBe('unavailable')
    expect(updated.left).toEqual(createEarAudiometryResult())
    expect(updated.right).toEqual(createEarAudiometryResult())
  })
})

describe('normalizeEarAudiometryResult', () => {
  it('removes degree from normal hearing results', () => {
    expect(
      normalizeEarAudiometryResult({
        classification: 'normal',
        degree: 'mild',
      }),
    ).toEqual({
      classification: 'normal',
      degree: null,
    })
  })

  it('preserves degree for hearing loss results', () => {
    expect(
      normalizeEarAudiometryResult({
        classification: 'mixed',
        degree: 'severe',
      }),
    ).toEqual({
      classification: 'mixed',
      degree: 'severe',
    })
  })
})

describe('normalizeAudiometryInformation', () => {
  it('normalizes findings and trims notes', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'
    information.left.degree = 'mild'
    information.right.classification = 'conductive'
    information.right.degree = 'moderate'
    information.notes = ' Example notes '

    const normalized = normalizeAudiometryInformation(information)

    expect(normalized.left.degree).toBeNull()
    expect(normalized.right.degree).toBe('moderate')
    expect(normalized.notes).toBe('Example notes')
    expect(information.notes).toBe(' Example notes ')
  })

  it('removes findings when audiometry is not performed', () => {
    const information = createAudiometryInformation()

    information.status = 'not-performed'
    information.left.classification = 'normal'

    const normalized = normalizeAudiometryInformation(information)

    expect(normalized.left).toEqual(createEarAudiometryResult())
    expect(normalized.right).toEqual(createEarAudiometryResult())
  })
})

describe('validateAudiometryInformation', () => {
  it('accepts default audiometry information', () => {
    expect(validateAudiometryInformation(createAudiometryInformation())).toEqual({})
  })

  it('accepts audiometry that was not performed', () => {
    const information = createAudiometryInformation()

    information.status = 'not-performed'

    expect(validateAudiometryInformation(information)).toEqual({})
  })

  it('accepts unavailable audiometry results', () => {
    const information = createAudiometryInformation()

    information.status = 'unavailable'

    expect(validateAudiometryInformation(information)).toEqual({})
  })

  it('requires findings when audiometry is performed', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'

    expect(validateAudiometryInformation(information)).toEqual({
      findings: expect.any(String),
    })
  })

  it('accepts findings for only one ear', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'

    expect(validateAudiometryInformation(information)).toEqual({})
  })

  it('accepts hearing loss without a recorded degree', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'conductive'

    expect(validateAudiometryInformation(information)).toEqual({})
  })

  it('rejects incompatible hearing loss degrees', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'
    information.left.degree = 'mild'
    information.right.degree = 'moderate'

    expect(validateAudiometryInformation(information)).toEqual({
      leftDegree: expect.any(String),
      rightDegree: expect.any(String),
    })
  })

  it('rejects excessive notes', () => {
    const information = createAudiometryInformation()

    information.notes = 'A'.repeat(1001)

    expect(validateAudiometryInformation(information)).toEqual({
      notes: expect.any(String),
    })
  })
})
