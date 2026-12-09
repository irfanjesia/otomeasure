import { describe, expect, it } from 'vitest'

import { createExportFixture } from './__tests__/fixtures'
import { generateMeasurementPdf } from './pdf-export'

import type { ExaminationExportData } from '../types/export'

const TEST_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8//8/AwMDEwMDAwMDAwAkBgMB/DXemwAAAABJRU5ErkJggg=='

function createPdfFixture() {
  const { data } = createExportFixture()

  const scaleX = 2 / data.imageWidth
  const scaleY = 2 / data.imageHeight
  const areaScale = scaleX * scaleY

  const pdfData: ExaminationExportData = {
    ...data,
    imageWidth: 2,
    imageHeight: 2,
    annotations: data.annotations.map((annotation) => {
      if (annotation.type === 'ellipse') {
        return {
          ...annotation,
          center: {
            x: annotation.center.x * scaleX,
            y: annotation.center.y * scaleY,
          },
          radiusX: annotation.radiusX * scaleX,
          radiusY: annotation.radiusY * scaleY,
        }
      }

      return {
        ...annotation,
        points: annotation.points.map((point) => ({
          x: point.x * scaleX,
          y: point.y * scaleY,
        })),
      }
    }),
    measurement: {
      ...data.measurement,
      membraneArea: data.measurement.membraneArea * areaScale,
      perforatedArea: data.measurement.perforatedArea * areaScale,
      remainingArea: data.measurement.remainingArea * areaScale,
      perforations: data.measurement.perforations.map((perforation) => ({
        ...perforation,
        area: perforation.area * areaScale,
      })),
    },
  }

  const bytes = Uint8Array.from(atob(TEST_PNG), (character) => character.charCodeAt(0))

  const image = new Blob([bytes], {
    type: 'image/png',
  })

  return {
    data: pdfData,
    image,
  }
}

async function getPdfPageCount(blob: Blob): Promise<number> {
  const content = await blob.text()

  const pageTree = content.match(/\/Type\s*\/Pages\b[\s\S]*?\/Count\s+(\d+)/)

  if (!pageTree) {
    throw new Error('Unable to determine PDF page count.')
  }

  return Number(pageTree[1])
}

describe('generateMeasurementPdf', () => {
  it('generates a PDF blob', async () => {
    const { data, image } = createPdfFixture()

    const pdf = await generateMeasurementPdf(data, image)

    expect(pdf.type).toBe('application/pdf')
    expect(pdf.size).toBeGreaterThan(0)
  })

  it('generates a recognizable PDF document', async () => {
    const { data, image } = createPdfFixture()

    const pdf = await generateMeasurementPdf(data, image)

    const header = await pdf.slice(0, 8).text()

    expect(header).toMatch(/^%PDF-/)
  })

  it('rejects mismatched image dimensions', async () => {
    const { data, image } = createPdfFixture()

    data.imageWidth = 500

    await expect(generateMeasurementPdf(data, image)).rejects.toThrow(
      'does not match the examination dimensions',
    )
  })

  it('fits a standard examination report on one page', async () => {
    const { data, image } = createPdfFixture()

    const pdf = await generateMeasurementPdf(data, image)

    expect(await getPdfPageCount(pdf)).toBe(1)
  })

  it('creates additional pages for large perforation breakdowns', async () => {
    const { data, image } = createPdfFixture()

    const perforations = Array.from({ length: 50 }, (_, index) => ({
      annotationId: `p${index + 1}`,
      area: data.measurement.membraneArea / 200,
      percentage: 0.5,
    }))

    const membrane = data.annotations[0]

    const template = data.annotations[1]

    data.annotations = [
      membrane,
      ...perforations.map((perforation) => ({
        ...structuredClone(template),
        id: perforation.annotationId,
      })),
    ]

    data.measurement = {
      ...data.measurement,
      perforationCount: perforations.length,
      perforations,
    }

    const pdf = await generateMeasurementPdf(data, image)

    expect(await getPdfPageCount(pdf)).toBeGreaterThan(2)
  })
})
