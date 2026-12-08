import { describe, expect, it } from 'vitest'

import {
  formatArea,
  formatPercentage,
  getAnnotationLabel,
  getMeasurementIssueAnnotationIds,
  getMeasurementIssueMessage,
} from './measurement-format'

import { createRectangle } from './__tests__/fixtures'

describe('formatArea', () => {
  it('formats area with pixel units', () => {
    expect(formatArea(12345.678)).toBe('12,345.68 px²')
  })

  it('preserves small nonzero areas', () => {
    expect(formatArea(0.001)).toBe('<0.01 px²')
  })

  it('formats zero area', () => {
    expect(formatArea(0)).toBe('0 px²')
  })
})

describe('formatPercentage', () => {
  it('formats percentages to two decimal places', () => {
    expect(formatPercentage(25)).toBe('25.00%')
    expect(formatPercentage(45.556)).toBe('45.56%')
  })

  it('does not display small perforations as zero', () => {
    expect(formatPercentage(0.001)).toBe('<0.01%')
  })

  it('does not round incomplete perforation to 100 percent', () => {
    expect(formatPercentage(99.999)).toBe('>99.99%')
  })

  it('formats exact percentage boundaries', () => {
    expect(formatPercentage(0)).toBe('0.00%')
    expect(formatPercentage(100)).toBe('100.00%')
  })
})

describe('measurement annotation labels', () => {
  const annotations = [
    createRectangle('membrane', 'membrane', 0, 0, 200, 200),
    createRectangle('p1', 'perforation', 10, 10, 20, 20),
    createRectangle('p2', 'perforation', 50, 50, 20, 20),
  ]

  it('labels the membrane correctly', () => {
    expect(getAnnotationLabel('membrane', annotations)).toBe('Tympanic membrane')
  })

  it('numbers perforations in annotation order', () => {
    expect(getAnnotationLabel('p1', annotations)).toBe('Perforation 01')

    expect(getAnnotationLabel('p2', annotations)).toBe('Perforation 02')
  })

  it('returns the annotation IDs associated with an issue', () => {
    expect(
      getMeasurementIssueAnnotationIds({
        type: 'overlapping-perforations',
        annotationIds: ['p1', 'p2'],
      }),
    ).toEqual(['p1', 'p2'])
  })

  it('formats an overlap validation message', () => {
    expect(
      getMeasurementIssueMessage(
        {
          type: 'overlapping-perforations',
          annotationIds: ['p1', 'p2'],
        },
        annotations,
      ),
    ).toBe('Perforation 01 and Perforation 02 overlap or touch.')
  })
})
