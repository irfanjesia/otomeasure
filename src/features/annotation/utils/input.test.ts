import { describe, expect, it } from 'vitest'

import { DEFAULT_ANNOTATION_INPUT_SETTINGS } from '../constants/input'
import {
  canScrollCanvasPage,
  createAnnotationInputSettings,
  getPointerInteraction,
  normalizePointerType,
} from './input'

describe('createAnnotationInputSettings', () => {
  it('uses standard input mode by default', () => {
    expect(createAnnotationInputSettings()).toEqual({
      mode: 'standard',
    })
  })

  it('creates independent settings objects', () => {
    const first = createAnnotationInputSettings()
    const second = createAnnotationInputSettings()

    first.mode = 'pen-only'

    expect(second).toEqual(DEFAULT_ANNOTATION_INPUT_SETTINGS)
  })
})

describe('canScrollCanvasPage', () => {
  it('allows native scrolling when the standard select tool is idle', () => {
    expect(canScrollCanvasPage('standard', 'select', false)).toBe(true)
  })

  it('keeps touch capture while a standard annotation is selected', () => {
    expect(canScrollCanvasPage('standard', 'select', true)).toBe(false)
  })

  it.each(['pan', 'freehand', 'polygon', 'ellipse'] as const)(
    'keeps touch capture for the %s tool',
    (tool) => {
      expect(canScrollCanvasPage('standard', tool, false)).toBe(false)
      expect(canScrollCanvasPage('standard', tool, true)).toBe(false)
    },
  )

  it.each(['select', 'pan', 'freehand', 'polygon', 'ellipse'] as const)(
    'preserves pen-only touch navigation for the %s tool',
    (tool) => {
      expect(canScrollCanvasPage('pen-only', tool, false)).toBe(false)
      expect(canScrollCanvasPage('pen-only', tool, true)).toBe(false)
    },
  )
})

describe('normalizePointerType', () => {
  it.each(['mouse', 'pen', 'touch'] as const)(
    'preserves recognized pointer type: %s',
    (pointerType) => {
      expect(normalizePointerType(pointerType)).toBe(pointerType)
    },
  )

  it.each(['', 'unknown', 'unsupported'])(
    'normalizes unsupported pointer type: %s',
    (pointerType) => {
      expect(normalizePointerType(pointerType)).toBe('unknown')
    },
  )
})

describe('getPointerInteraction', () => {
  describe('standard mode', () => {
    it.each(['mouse', 'pen', 'touch', 'unknown'] as const)(
      'allows tool interaction for %s input',
      (pointerType) => {
        expect(
          getPointerInteraction({
            inputMode: 'standard',
            pointerType,
            isPenActive: false,
            isPanMode: false,
          }),
        ).toBe('tool')
      },
    )
  })

  describe('pen-only mode', () => {
    it('allows pen interaction', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'pen',
          isPenActive: false,
          isPanMode: false,
        }),
      ).toBe('tool')
    })

    it('routes touch input to navigation', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'touch',
          isPenActive: false,
          isPanMode: false,
        }),
      ).toBe('navigation')
    })

    it('prevents mouse annotation interaction', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'mouse',
          isPenActive: false,
          isPanMode: false,
        }),
      ).toBe('ignore')
    })

    it('allows mouse input when the pan tool is selected', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'mouse',
          isPenActive: false,
          isPanMode: true,
        }),
      ).toBe('tool')
    })

    it('rejects unknown pointer input', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'unknown',
          isPenActive: false,
          isPanMode: false,
        }),
      ).toBe('ignore')
    })
  })

  describe('active pen protection', () => {
    it.each(['standard', 'pen-only'] as const)(
      'ignores touch input during an active pen stroke in %s mode',
      (inputMode) => {
        expect(
          getPointerInteraction({
            inputMode,
            pointerType: 'touch',
            isPenActive: true,
            isPanMode: false,
          }),
        ).toBe('ignore')
      },
    )

    it.each(['mouse', 'unknown'] as const)(
      'ignores %s input during an active pen stroke',
      (pointerType) => {
        expect(
          getPointerInteraction({
            inputMode: 'pen-only',
            pointerType,
            isPenActive: true,
            isPanMode: true,
          }),
        ).toBe('ignore')
      },
    )

    it('continues allowing active pen interaction', () => {
      expect(
        getPointerInteraction({
          inputMode: 'pen-only',
          pointerType: 'pen',
          isPenActive: true,
          isPanMode: false,
        }),
      ).toBe('tool')
    })
  })
})
