import { describe, expect, it } from 'vitest'

import { getClipboardImage } from './clipboard-image'

function createClipboardData(
  files: File[] = [],
  items: DataTransferItem[] = [],
): Pick<DataTransfer, 'files' | 'items'> {
  return {
    files: files as unknown as FileList,
    items: items as unknown as DataTransferItemList,
  }
}

function createClipboardItem(
  file: File | null,
  type = file?.type ?? 'image/png',
  kind = 'file',
): DataTransferItem {
  return {
    kind,
    type,
    getAsFile: () => file,
  } as DataTransferItem
}

describe('getClipboardImage', () => {
  it('returns an image from clipboard items', () => {
    const image = new File(['image'], 'image.png', {
      type: 'image/png',
    })

    const clipboardData = createClipboardData([], [createClipboardItem(image)])

    expect(getClipboardImage(clipboardData)).toBe(image)
  })

  it('falls back to clipboard files', () => {
    const image = new File(['image'], 'image.jpg', {
      type: 'image/jpeg',
    })

    expect(getClipboardImage(createClipboardData([image]))).toBe(image)
  })

  it('ignores non-image files', () => {
    const file = new File(['text'], 'document.txt', {
      type: 'text/plain',
    })

    expect(getClipboardImage(createClipboardData([file]))).toBeNull()
  })

  it('ignores clipboard text items', () => {
    const clipboardData = createClipboardData(
      [],
      [createClipboardItem(null, 'text/plain', 'string')],
    )

    expect(getClipboardImage(clipboardData)).toBeNull()
  })

  it('returns the first available image', () => {
    const first = new File(['first'], 'first.png', {
      type: 'image/png',
    })
    const second = new File(['second'], 'second.jpg', {
      type: 'image/jpeg',
    })

    const clipboardData = createClipboardData(
      [],
      [createClipboardItem(first), createClipboardItem(second)],
    )

    expect(getClipboardImage(clipboardData)).toBe(first)
  })

  it('skips unavailable clipboard image items', () => {
    const image = new File(['image'], 'image.png', {
      type: 'image/png',
    })

    const clipboardData = createClipboardData(
      [],
      [createClipboardItem(null), createClipboardItem(image)],
    )

    expect(getClipboardImage(clipboardData)).toBe(image)
  })

  it('returns unsupported image formats for downstream validation', () => {
    const image = new File(['image'], 'image.webp', {
      type: 'image/webp',
    })

    expect(getClipboardImage(createClipboardData([image]))).toBe(image)
  })

  it('returns null for an empty clipboard', () => {
    expect(getClipboardImage(createClipboardData())).toBeNull()
  })
})
