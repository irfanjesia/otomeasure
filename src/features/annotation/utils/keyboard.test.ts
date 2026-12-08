import { describe, expect, it } from 'vitest'

import { getHistoryShortcut, hasModifierKey, isIgnoredKeyboardEvent } from './keyboard'

function createKeyboardEvent(overrides: Partial<KeyboardEvent> = {}): KeyboardEvent {
  return {
    key: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    defaultPrevented: false,
    isComposing: false,
    repeat: false,
    ...overrides,
  } as KeyboardEvent
}

describe('isIgnoredKeyboardEvent', () => {
  it('accepts a normal keyboard event', () => {
    expect(isIgnoredKeyboardEvent(createKeyboardEvent())).toBe(false)
  })

  it.each(['defaultPrevented', 'isComposing', 'repeat'] as const)(
    'ignores events with %s enabled',
    (property) => {
      expect(isIgnoredKeyboardEvent(createKeyboardEvent({ [property]: true }))).toBe(true)
    },
  )
})

describe('hasModifierKey', () => {
  it('accepts an unmodified key', () => {
    expect(hasModifierKey(createKeyboardEvent())).toBe(false)
  })

  it.each(['ctrlKey', 'metaKey', 'altKey', 'shiftKey'] as const)(
    'detects the %s modifier',
    (modifier) => {
      expect(hasModifierKey(createKeyboardEvent({ [modifier]: true }))).toBe(true)
    },
  )
})

describe('getHistoryShortcut', () => {
  it.each([
    { key: 'z', ctrlKey: true },
    { key: 'z', metaKey: true },
    { key: 'Z', ctrlKey: true },
  ])('recognizes undo shortcuts: %o', (event) => {
    expect(getHistoryShortcut(createKeyboardEvent(event))).toBe('undo')
  })

  it.each([
    { key: 'y', ctrlKey: true },
    { key: 'y', metaKey: true },
    { key: 'z', ctrlKey: true, shiftKey: true },
    { key: 'z', metaKey: true, shiftKey: true },
  ])('recognizes redo shortcuts: %o', (event) => {
    expect(getHistoryShortcut(createKeyboardEvent(event))).toBe('redo')
  })

  it.each([
    { key: 'z' },
    { key: 'y' },
    { key: 'z', altKey: true },
    { key: 'z', ctrlKey: true, altKey: true },
    { key: 'y', ctrlKey: true, shiftKey: true },
    { key: 'x', ctrlKey: true },
  ])('ignores unrelated shortcuts: %o', (event) => {
    expect(getHistoryShortcut(createKeyboardEvent(event))).toBeNull()
  })
})
