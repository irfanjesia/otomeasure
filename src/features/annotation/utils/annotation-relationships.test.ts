import { describe, expect, it } from 'vitest'

import { getPointLocation, validateAnnotationRelationships } from './annotation-relationships'

import { createEllipse, createPolygon, createRectangle } from './__tests__/fixtures'

describe('getPointLocation', () => {
  const boundary = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]

  it('identifies an interior point', () => {
    expect(getPointLocation({ x: 50, y: 50 }, boundary)).toBe('inside')
  })

  it('identifies an exterior point', () => {
    expect(getPointLocation({ x: 150, y: 50 }, boundary)).toBe('outside')
  })

  it('identifies a boundary point', () => {
    expect(getPointLocation({ x: 0, y: 50 }, boundary)).toBe('boundary')
  })
})

describe('validateAnnotationRelationships', () => {
  const membrane = createRectangle('membrane', 'membrane', 0, 0, 200, 200)

  it('accepts a contained polygon', () => {
    const perforation = createRectangle('p1', 'perforation', 20, 20, 50, 50)

    expect(validateAnnotationRelationships(membrane, [perforation])).toEqual([])
  })

  it('accepts a contained ellipse', () => {
    const perforation = createEllipse('p1', 'perforation', 100, 100, 25)

    expect(validateAnnotationRelationships(membrane, [perforation])).toEqual([])
  })

  it('accepts a polygon sharing the membrane edge', () => {
    const perforation = createRectangle('p1', 'perforation', 0, 20, 30, 50)

    expect(validateAnnotationRelationships(membrane, [perforation])).toEqual([])
  })

  it('rejects a perforation outside the membrane', () => {
    const perforation = createRectangle('p1', 'perforation', 180, 180, 50, 50)

    expect(validateAnnotationRelationships(membrane, [perforation])).toEqual([
      {
        type: 'perforation-outside-membrane',
        annotationId: 'p1',
      },
    ])
  })

  it('detects overlapping perforations', () => {
    const first = createEllipse('p1', 'perforation', 80, 100, 30)

    const second = createEllipse('p2', 'perforation', 110, 100, 30)

    expect(validateAnnotationRelationships(membrane, [first, second])).toEqual([
      {
        type: 'overlapping-perforations',
        annotationIds: ['p1', 'p2'],
      },
    ])
  })

  it('detects nested perforations', () => {
    const first = createRectangle('p1', 'perforation', 50, 50, 100, 100)

    const second = createEllipse('p2', 'perforation', 100, 100, 15)

    expect(validateAnnotationRelationships(membrane, [first, second])).toEqual([
      {
        type: 'overlapping-perforations',
        annotationIds: ['p1', 'p2'],
      },
    ])
  })

  it('accepts separated perforations', () => {
    const first = createEllipse('p1', 'perforation', 50, 100, 20)

    const second = createRectangle('p2', 'perforation', 130, 80, 30, 40)

    expect(validateAnnotationRelationships(membrane, [first, second])).toEqual([])
  })

  it('rejects touching perforation boundaries', () => {
    const first = createRectangle('p1', 'perforation', 20, 20, 40, 40)

    const second = createRectangle('p2', 'perforation', 60, 20, 40, 40)

    expect(validateAnnotationRelationships(membrane, [first, second])).toEqual([
      {
        type: 'overlapping-perforations',
        annotationIds: ['p1', 'p2'],
      },
    ])
  })

  it('detects edges outside a concave membrane', () => {
    const concaveMembrane = createPolygon('membrane', 'membrane', [
      { x: 0, y: 0 },
      { x: 200, y: 0 },
      { x: 200, y: 200 },
      { x: 140, y: 200 },
      { x: 140, y: 60 },
      { x: 60, y: 60 },
      { x: 60, y: 200 },
      { x: 0, y: 200 },
    ])

    const perforation = createRectangle('p1', 'perforation', 20, 100, 160, 40)

    expect(validateAnnotationRelationships(concaveMembrane, [perforation])).toEqual([
      {
        type: 'perforation-outside-membrane',
        annotationId: 'p1',
      },
    ])
  })

  it('reports uncertain containment near a curved boundary', () => {
    const perforation = createEllipse('p1', 'perforation', 20, 100, 20)

    expect(validateAnnotationRelationships(membrane, [perforation])).toEqual([
      {
        type: 'uncertain-containment',
        annotationId: 'p1',
      },
    ])
  })

  it('reports uncertainty for nearly touching ellipses', () => {
    const first = createEllipse('p1', 'perforation', 50, 100, 20)

    const second = createEllipse('p2', 'perforation', 90.001, 100, 20)

    expect(validateAnnotationRelationships(membrane, [first, second])).toEqual([
      {
        type: 'uncertain-overlap',
        annotationIds: ['p1', 'p2'],
      },
    ])
  })
})
