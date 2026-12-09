import { describe, expect, it } from 'vitest'

import { createExportFixture } from './__tests__/fixtures'
import { getExportFileName } from './file-download'

import type { ExportFormat } from '../types/export'

describe('getExportFileName', () => {
  const formats: ExportFormat[] = ['pdf', 'png', 'csv']

  it.each(formats)('generates a consistent %s filename', (format) => {
    const { data } = createExportFixture()

    expect(getExportFileName(data, format)).toBe(`otomeasure-left-20261208-151500Z.${format}`)
  })

  it('includes the correct ear side', () => {
    const { data } = createExportFixture()

    data.earSide = 'right'

    expect(getExportFileName(data, 'pdf')).toBe('otomeasure-right-20261208-151500Z.pdf')
  })

  it('excludes the original image filename', () => {
    const { data } = createExportFixture('private-examination-image.png')

    expect(getExportFileName(data, 'pdf')).not.toContain(data.imageName)
  })

  it('removes timestamp milliseconds', () => {
    const { data } = createExportFixture()

    data.exportedAt = '2026-12-08T15:15:00.123Z'

    expect(getExportFileName(data, 'pdf')).toBe('otomeasure-left-20261208-151500Z.pdf')
  })
})
