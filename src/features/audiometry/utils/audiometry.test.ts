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
  it.each(['left', 'right'] as const)('preserves findings only for the %s ear', (earSide) => {
    const information = createAudiometryInformation()
    const otherEarSide = earSide === 'left' ? 'right' : 'left'

    information.status = 'performed'
    information[earSide].classification = 'conductive'
    information[earSide].degree = 'moderate'
    information[otherEarSide].classification = 'normal'
    information.notes = ' Example notes '

    const normalized = normalizeAudiometryInformation(information, earSide)

    expect(normalized[earSide]).toEqual({
      classification: 'conductive',
      degree: 'moderate',
    })

    expect(normalized[otherEarSide]).toEqual(createEarAudiometryResult())

    expect(normalized.notes).toBe('Example notes')
    expect(information.notes).toBe(' Example notes ')
    expect(information[otherEarSide].classification).toBe('normal')
    expect(normalized[earSide]).not.toBe(information[earSide])
  })

  it('removes incompatible degree from the examined ear', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'
    information.left.degree = 'mild'

    const normalized = normalizeAudiometryInformation(information, 'left')

    expect(normalized.left).toEqual({
      classification: 'normal',
      degree: null,
    })
  })

  it.each(['not-recorded', 'not-performed', 'unavailable'] as const)(
    'removes all findings for status %s',
    (status) => {
      const information = createAudiometryInformation()

      information.status = status
      information.left.classification = 'normal'
      information.right.classification = 'conductive'
      information.right.degree = 'moderate'

      const normalized = normalizeAudiometryInformation(information, 'left')

      expect(normalized.left).toEqual(createEarAudiometryResult())
      expect(normalized.right).toEqual(createEarAudiometryResult())
    },
  )
})

describe('validateAudiometryInformation', () => {
  it.each(['left', 'right'] as const)('accepts default information for the %s ear', (earSide) => {
    expect(validateAudiometryInformation(createAudiometryInformation(), earSide)).toEqual({})
  })

  it.each(['not-performed', 'unavailable'] as const)(
    'accepts audiometry with status %s',
    (status) => {
      const information = createAudiometryInformation()

      information.status = status

      expect(validateAudiometryInformation(information, 'left')).toEqual({})
    },
  )

  it.each(['left', 'right'] as const)('requires findings for the examined %s ear', (earSide) => {
    const information = createAudiometryInformation()

    information.status = 'performed'

    expect(validateAudiometryInformation(information, earSide)).toEqual({
      findings: expect.any(String),
    })
  })

  it.each(['left', 'right'] as const)('accepts findings for the examined %s ear', (earSide) => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information[earSide].classification = 'normal'

    expect(validateAudiometryInformation(information, earSide)).toEqual({})
  })

  it.each(['left', 'right'] as const)(
    'rejects findings recorded only for the opposite of the %s ear',
    (earSide) => {
      const information = createAudiometryInformation()
      const otherEarSide = earSide === 'left' ? 'right' : 'left'

      information.status = 'performed'
      information[otherEarSide].classification = 'normal'

      expect(validateAudiometryInformation(information, earSide)).toEqual({
        findings: expect.any(String),
      })
    },
  )

  it('accepts hearing loss without a recorded degree', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'conductive'

    expect(validateAudiometryInformation(information, 'left')).toEqual({})
  })

  it.each(['left', 'right'] as const)(
    'rejects an incompatible degree for the %s ear',
    (earSide) => {
      const information = createAudiometryInformation()

      information.status = 'performed'
      information[earSide].classification = 'normal'
      information[earSide].degree = 'mild'

      expect(validateAudiometryInformation(information, earSide)).toEqual({
        [`${earSide}Degree`]: expect.any(String),
      })
    },
  )

  it('ignores incompatible findings in the unexamined ear', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left.classification = 'normal'
    information.right.degree = 'moderate'

    expect(validateAudiometryInformation(information, 'left')).toEqual({})
  })

  it('rejects excessive notes', () => {
    const information = createAudiometryInformation()

    information.notes = 'A'.repeat(1001)

    expect(validateAudiometryInformation(information, 'left')).toEqual({
      notes: expect.any(String),
    })
  })
})

describe('bilateral audiometry', () => {
  it('preserves independent findings for both ears', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left = { classification: 'conductive', degree: 'moderate' }
    information.right = { classification: 'sensorineural', degree: 'mild' }

    const normalized = normalizeAudiometryInformation(information, 'bilateral')

    expect(normalized.left).toEqual(information.left)
    expect(normalized.right).toEqual(information.right)
    expect(normalized.left).not.toBe(information.left)
    expect(normalized.right).not.toBe(information.right)
    expect(validateAudiometryInformation(normalized, 'bilateral')).toEqual({})
  })

  it.each(['left', 'right'] as const)('accepts findings for only the %s ear', (side) => {
    const information = createAudiometryInformation()
    information.status = 'performed'
    information[side] = { classification: 'mixed', degree: 'moderate' }
    const otherSide = side === 'left' ? 'right' : 'left'

    expect(validateAudiometryInformation(information, 'bilateral')).toEqual({})
    const normalized = normalizeAudiometryInformation(information, 'bilateral')
    expect(normalized[side]).toEqual(information[side])
    expect(normalized[otherSide]).toEqual(createEarAudiometryResult())
  })

  it('requires at least one assessed ear when audiometry is performed', () => {
    const information = createAudiometryInformation()
    information.status = 'performed'

    expect(validateAudiometryInformation(information, 'bilateral')).toEqual({
      findings: expect.any(String),
    })
  })

  it('rejects a degree on an unassessed ear even when the other ear is assessed', () => {
    const information = createAudiometryInformation()
    information.status = 'performed'
    information.left.classification = 'normal'
    information.right.degree = 'mild'

    expect(validateAudiometryInformation(information, 'bilateral')).toEqual({
      rightDegree: expect.any(String),
    })
  })

  it('reports incompatible degrees independently', () => {
    const information = createAudiometryInformation()

    information.status = 'performed'
    information.left = { classification: 'normal', degree: 'mild' }
    information.right = { classification: 'normal', degree: 'moderate' }

    expect(validateAudiometryInformation(information, 'bilateral')).toEqual({
      leftDegree: expect.any(String),
      rightDegree: expect.any(String),
    })

    const normalized = normalizeAudiometryInformation(information, 'bilateral')

    expect(normalized.left.degree).toBeNull()
    expect(normalized.right.degree).toBeNull()
  })

  it.each(['not-recorded', 'not-performed', 'unavailable'] as const)(
    'clears both findings for status %s',
    (status) => {
      const information = createAudiometryInformation()

      information.status = status
      information.left.classification = 'normal'
      information.right.classification = 'normal'

      const normalized = normalizeAudiometryInformation(information, 'bilateral')

      expect(normalized.left).toEqual(createEarAudiometryResult())
      expect(normalized.right).toEqual(createEarAudiometryResult())
      expect(validateAudiometryInformation(information, 'bilateral')).toEqual({})
    },
  )
})
