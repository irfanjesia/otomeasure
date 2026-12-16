import { describe, expect, it } from 'vitest'

import { createCombinedExportFixture } from './__tests__/fixtures'
import { generateExaminationPdf, generateMeasurementPdf } from './pdf-export'

import type { BilateralExaminationExportData, CombinedExaminationExportData } from '../types/export'

const TEST_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8//8/AwMDEwMDAwMDAwAkBgMB/DXemwAAAABJRU5ErkJggg=='

function createPdfFixture() {
  const { data } = createCombinedExportFixture()

  const scaleX = 2 / data.imageWidth
  const scaleY = 2 / data.imageHeight
  const areaScale = scaleX * scaleY

  const pdfData: CombinedExaminationExportData = {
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

  it('allocates an ear page and a separate notes page for a small report', async () => {
    const { data, image } = createPdfFixture()

    const pdf = await generateMeasurementPdf(data, image)

    const pageCount = await getPdfPageCount(pdf)

    expect(pageCount).toBe(2)
  })

  it('keeps five perforations and performed audiometry on one ear page', async () => {
    const { data, image } = createPdfFixture()
    const [membrane, template] = data.annotations
    const perforations = Array.from({ length: 5 }, (_, index) => ({
      annotationId: `p${index + 1}`,
      area: data.measurement.perforatedArea / 5,
      percentage: data.measurement.perforationPercentage / 5,
    }))

    data.annotations = [
      membrane,
      ...perforations.map(({ annotationId }) => ({
        ...structuredClone(template),
        id: annotationId,
      })),
    ]
    data.measurement = { ...data.measurement, perforationCount: 5, perforations }
    data.audiometry.status = 'performed'
    data.audiometry.left.classification = 'conductive'
    data.audiometry.left.degree = 'moderate'

    const pdf = await generateMeasurementPdf(data, image)

    expect(await getPdfPageCount(pdf)).toBe(2)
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

  it('generates a report with patient information', async () => {
    const { data, image } = createPdfFixture()

    data.information.patient.initials = 'AB'
    data.information.patient.age = 28
    data.information.patient.sex = 'male'
    data.information.notes = 'Examination observations'

    const pdf = await generateMeasurementPdf(data, image)

    expect(pdf.type).toBe('application/pdf')
    expect(pdf.size).toBeGreaterThan(0)
  })

  it.each(['left', 'right'] as const)(
    'generates a report with audiometry findings for the %s ear',
    async (earSide) => {
      const { data, image } = createPdfFixture()

      data.earSide = earSide
      data.audiometry.status = 'performed'
      data.audiometry[earSide].classification = 'conductive'
      data.audiometry[earSide].degree = 'moderate'
      data.audiometry.notes = 'Audiometry observations'

      const pdf = await generateMeasurementPdf(data, image)

      expect(pdf.type).toBe('application/pdf')
      expect(pdf.size).toBeGreaterThan(0)
    },
  )

  it('supports all audiometry statuses', async () => {
    const { data, image } = createPdfFixture()

    for (const status of ['not-recorded', 'not-performed', 'unavailable'] as const) {
      data.audiometry.status = status

      const pdf = await generateMeasurementPdf(data, image)

      expect(pdf.type).toBe('application/pdf')
      expect(pdf.size).toBeGreaterThan(0)
    }
  })

  it('creates additional pages for long examination notes', async () => {
    const { data, image } = createPdfFixture()

    const baselinePdf = await generateMeasurementPdf(data, image)
    const baselinePageCount = await getPdfPageCount(baselinePdf)

    const notes = Array.from({ length: 90 }, (_, index) => `Note ${index + 1}`).join('\n')

    data.information.notes = notes
    data.audiometry.notes = notes

    const pdf = await generateMeasurementPdf(data, image)

    expect(await getPdfPageCount(pdf)).toBeGreaterThan(baselinePageCount)
  })
})

function createBilateralPdfFixture() {
  const { data, image } = createPdfFixture()
  const bilateral: BilateralExaminationExportData = {
    earSide: 'bilateral',
    exportedAt: data.exportedAt,
    information: data.information,
    audiometry: data.audiometry,
    ears: [data, { ...data, earSide: 'right' }],
  }
  const images = [
    { earSide: 'left' as const, blob: image },
    { earSide: 'right' as const, blob: image },
  ]

  return { data: bilateral, images }
}

describe('generateExaminationPdf', () => {
  it('renders both ears in one document, regardless of image input order', async () => {
    const { data, images } = createBilateralPdfFixture()

    data.audiometry.status = 'performed'
    data.audiometry.left.classification = 'conductive'
    data.audiometry.right.classification = 'normal'

    const pdf = await generateExaminationPdf(data, images.reverse())

    expect(pdf.type).toBe('application/pdf')
    expect(await pdf.slice(0, 8).text()).toMatch(/^%PDF-/)
    expect(await getPdfPageCount(pdf)).toBeGreaterThanOrEqual(2)
  })

  it('allocates a separate page to each ear even for small reports', async () => {
    const { data, images } = createBilateralPdfFixture()

    data.audiometry.status = 'not-recorded'
    data.information.notes = ''
    data.audiometry.notes = ''

    const pdf = await generateExaminationPdf(data, images)

    expect(await getPdfPageCount(pdf)).toBe(3)
  })

  it('allows bilateral reports with extensive notes to span more pages', async () => {
    const { data, images } = createBilateralPdfFixture()
    const baseline = await getPdfPageCount(await generateExaminationPdf(data, images))
    const notes = Array.from({ length: 90 }, (_, index) => `Note ${index + 1}`).join('\n')

    data.information.notes = notes
    data.audiometry.notes = notes

    const pdf = await generateExaminationPdf(data, images)

    expect(await getPdfPageCount(pdf)).toBeGreaterThan(baseline)
  })

  it.each(['left', 'right'] as const)(
    'renders bilateral reports with only the %s ear assessed',
    async (side) => {
      const { data, images } = createBilateralPdfFixture()
      data.audiometry.status = 'performed'
      data.audiometry[side].classification = 'normal'
      const otherSide = side === 'left' ? 'right' : 'left'
      data.audiometry[otherSide] = { classification: null, degree: null }

      const pdf = await generateExaminationPdf(data, images)

      expect(pdf.type).toBe('application/pdf')
      expect(await getPdfPageCount(pdf)).toBe(3)
    },
  )

  it('keeps five perforations per ear and partial audiometry in three pages', async () => {
    const { data, images } = createBilateralPdfFixture()

    for (const ear of data.ears) {
      const [membrane, template] = ear.annotations
      const perforations = Array.from({ length: 5 }, (_, index) => ({
        annotationId: `p${index + 1}`,
        area: ear.measurement.perforatedArea / 5,
        percentage: ear.measurement.perforationPercentage / 5,
      }))

      ear.annotations = [
        membrane,
        ...perforations.map(({ annotationId }) => ({
          ...structuredClone(template),
          id: annotationId,
        })),
      ]
      ear.measurement = { ...ear.measurement, perforationCount: 5, perforations }
    }

    data.audiometry.status = 'performed'
    data.audiometry.left = { classification: 'mixed', degree: 'moderate' }
    data.audiometry.right = { classification: null, degree: null }

    const pdf = await generateExaminationPdf(data, images)

    expect(await getPdfPageCount(pdf)).toBe(3)
  })

  it('rejects missing or duplicate ear images', async () => {
    const { data, images } = createBilateralPdfFixture()

    await expect(generateExaminationPdf(data, images.slice(0, 1))).rejects.toThrow(
      'Missing or duplicate',
    )
    await expect(generateExaminationPdf(data, [images[0], images[0]])).rejects.toThrow(
      'Missing or duplicate',
    )
  })

  it('rejects dimension mismatches on the second ear', async () => {
    const { data, images } = createBilateralPdfFixture()

    data.ears[1].imageWidth = 500

    await expect(generateExaminationPdf(data, images)).rejects.toThrow(
      'does not match the examination dimensions',
    )
  })
})
