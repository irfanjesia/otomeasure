import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAnnotationId } from './annotation-id'

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

describe('createAnnotationId', () => {
  const originalCrypto = globalThis.crypto

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('generates a valid version 4 UUID', () => {
    expect(createAnnotationId()).toMatch(UUID_V4_PATTERN)
  })

  it('generates unique annotation IDs', () => {
    const ids = Array.from({ length: 100 }, () => createAnnotationId())

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses the native randomUUID method when available', () => {
    const expectedId = '12345678-1234-4234-8234-123456789abc'
    const randomUUID = vi.fn(() => expectedId)

    vi.stubGlobal('crypto', {
      randomUUID,
      getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
    })

    expect(createAnnotationId()).toBe(expectedId)
    expect(randomUUID).toHaveBeenCalledOnce()
  })

  describe('insecure context fallback', () => {
    it('generates a valid UUID when randomUUID is unavailable', () => {
      vi.stubGlobal('crypto', {
        getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
      })

      expect(createAnnotationId()).toMatch(UUID_V4_PATTERN)
    })

    it('generates unique IDs using the fallback implementation', () => {
      vi.stubGlobal('crypto', {
        getRandomValues: originalCrypto.getRandomValues.bind(originalCrypto),
      })

      const ids = Array.from({ length: 100 }, () => createAnnotationId())

      expect(new Set(ids).size).toBe(ids.length)
    })

    it('sets the correct UUID version and variant bits', () => {
      const getRandomValues = vi.fn((bytes: Uint8Array) => bytes.fill(0xff))

      vi.stubGlobal('crypto', {
        getRandomValues,
      })

      expect(createAnnotationId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff')
      expect(getRandomValues).toHaveBeenCalledOnce()
    })
  })
})
