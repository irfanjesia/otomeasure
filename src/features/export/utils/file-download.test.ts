import { afterEach, describe, expect, it, vi } from 'vitest'

import { createCombinedExportFixture } from './__tests__/fixtures'
import { downloadBlob, getExportFileName } from './file-download'

import type { BilateralExaminationExportData, ExportFormat } from '../types/export'

describe('getExportFileName', () => {
  function createFilenameFixture(imageName = 'examination.png') {
    const { data } = createCombinedExportFixture(imageName)

    data.exportedAt = new Date(2026, 11, 9, 14, 5, 30).toISOString()

    return data
  }

  const formats: [ExportFormat, string][] = [
    ['pdf', 'Report.pdf'],
    ['png', 'Annotated.png'],
    ['csv', 'Data.csv'],
  ]

  it.each(formats)('generates a consistent %s filename', (format, suffix) => {
    const data = createFilenameFixture()

    expect(getExportFileName(data, format)).toBe(`OtoMeasure_AS_20261209_140530_${suffix}`)
  })

  it('includes the correct ear side', () => {
    const data = createFilenameFixture()

    data.earSide = 'right'

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AD_20261209_140530_Report.pdf')
  })

  it('excludes the original image filename', () => {
    const data = createFilenameFixture('private-examination-image.png')

    expect(getExportFileName(data, 'pdf')).not.toContain(data.imageName)
  })

  it('normalizes patient initials', () => {
    const data = createFilenameFixture()

    data.information.patient.initials = '  ab  '

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AB_AS_20261209_140530_Report.pdf')
  })

  it('sanitizes unsupported filename characters', () => {
    const data = createFilenameFixture()

    data.information.patient.initials = 'A/B:C*'

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_A-B-C_AS_20261209_140530_Report.pdf')
  })

  it('omits empty patient initials', () => {
    const data = createFilenameFixture()

    data.information.patient.initials = ''

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AS_20261209_140530_Report.pdf')
  })

  it('omits initials containing only unsupported characters', () => {
    const data = createFilenameFixture()

    data.information.patient.initials = '///'

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AS_20261209_140530_Report.pdf')
  })

  it('removes timestamp milliseconds', () => {
    const data = createFilenameFixture()

    data.exportedAt = new Date(2026, 11, 9, 14, 5, 30, 123).toISOString()

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AS_20261209_140530_Report.pdf')
  })

  it('pads single-digit date and time values', () => {
    const data = createFilenameFixture()

    data.exportedAt = new Date(2026, 0, 2, 3, 4, 5).toISOString()

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AS_20260102_030405_Report.pdf')
  })

  it('rejects an invalid export timestamp', () => {
    const data = createFilenameFixture()

    data.exportedAt = 'invalid'

    expect(() => getExportFileName(data, 'pdf')).toThrow('Invalid export timestamp.')
  })
})

describe('bilateral export filenames', () => {
  function createBilateralFixture(): BilateralExaminationExportData {
    const { data } = createCombinedExportFixture()
    const exportedAt = new Date(2026, 11, 9, 14, 5, 30).toISOString()

    return {
      earSide: 'bilateral',
      exportedAt,
      information: data.information,
      audiometry: data.audiometry,
      ears: [data, { ...data, earSide: 'right' }],
    }
  }

  it('uses AU for combined reports and data', () => {
    const data = createBilateralFixture()

    expect(getExportFileName(data, 'pdf')).toBe('OtoMeasure_AU_20261209_140530_Report.pdf')
    expect(getExportFileName(data, 'csv')).toBe('OtoMeasure_AU_20261209_140530_Data.csv')
  })

  it('uses the individual ear code for PNG images', () => {
    const data = createBilateralFixture()

    expect(getExportFileName(data, 'png', 'left')).toBe(
      'OtoMeasure_AS_20261209_140530_Annotated.png',
    )
    expect(getExportFileName(data, 'png', 'right')).toBe(
      'OtoMeasure_AD_20261209_140530_Annotated.png',
    )
    expect(() => getExportFileName(data, 'png')).toThrow('An ear side is required')
  })
})

describe('downloadBlob resource cleanup', () => {
  function createDownloadFixture() {
    vi.useFakeTimers()

    const link = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
    const createElement = vi.fn().mockReturnValue(link)
    const appendChild = vi.fn()
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    vi.stubGlobal('document', { createElement, body: { appendChild } })
    vi.stubGlobal('window', { setTimeout: globalThis.setTimeout })

    return { link, createElement, appendChild, createObjectURL, revokeObjectURL }
  }

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('removes the temporary link and revokes its URL after the download delay', () => {
    const { link, appendChild, createObjectURL, revokeObjectURL } = createDownloadFixture()
    const blob = new Blob(['report'])

    downloadBlob(blob, 'report.pdf')

    expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(blob)
    expect(link.href).toBe('blob:download')
    expect(link.download).toBe('report.pdf')
    expect(appendChild).toHaveBeenCalledExactlyOnceWith(link)
    expect(link.click).toHaveBeenCalledTimes(1)
    expect(link.remove).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(999)
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:download')
  })

  it('releases the link and URL even when the download click throws', () => {
    const { link, revokeObjectURL } = createDownloadFixture()

    link.click.mockImplementation(() => {
      throw new Error('Download failed')
    })

    expect(() => downloadBlob(new Blob(), 'report.pdf')).toThrow('Download failed')
    expect(link.remove).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1000)
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:download')
  })

  it('does not allocate an object URL if link creation fails', () => {
    const { createElement, createObjectURL } = createDownloadFixture()

    createElement.mockImplementation(() => {
      throw new Error('Link creation failed')
    })

    expect(() => downloadBlob(new Blob(), 'report.pdf')).toThrow('Link creation failed')
    expect(createObjectURL).not.toHaveBeenCalled()
  })
})
