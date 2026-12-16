import otomeasureReportLogo from '@/assets/otomeasure-report-logo.png?inline'

import { ANNOTATION_COLORS } from '@/features/annotation/constants/annotation'
import {
  formatArea,
  formatPercentage,
  getAnnotationLabel,
} from '@/features/annotation/utils/measurement-format'
import {
  AUDIOMETRY_STATUS_OPTIONS,
  HEARING_CLASSIFICATION_OPTIONS,
  HEARING_LOSS_DEGREE_OPTIONS,
} from '@/features/audiometry/constants/audiometry'
import { hasHearingLoss } from '@/features/audiometry/utils/audiometry'
import { PATIENT_SEX_OPTIONS } from '@/features/examination/constants/examination'

import type { EarAudiometryResult } from '@/features/audiometry/types/audiometry'
import type { EarSide } from '@/features/examination/types/examination'

import type {
  BilateralExaminationExportData,
  CombinedExaminationExportData,
  ExaminationExportData,
} from '../types/export'

const PAGE_MARGIN = 16
const FOOTER_HEIGHT = 25
const MAX_IMAGE_HEIGHT = 68
const SECTION_TITLE_HEIGHT = 8
const SECTION_CONTENT_GAP = 5
const SECTION_GAP = 7
const TABLE_TO_SECTION_GAP = 3
const DETAIL_ROW_HEIGHT = 6
const SEPARATOR_GAP = 7
const TABLE_HEADER_HEIGHT = 8
const TABLE_ROW_HEIGHT = 8
const EAR_COLUMN_GAP = 8
const EAR_IMAGE_COLUMN_WIDTH = 82
const HEADER_LOGO_SIZE = 11
const HEADER_LOGO_GAP = 3.5

const COLORS = {
  primary: '#07569D',
  foreground: '#172B42',
  muted: '#64748B',
  border: '#E2E8F0',
  background: '#F4F7FB',
}

export async function generateMeasurementPdf(
  data: CombinedExaminationExportData,
  annotatedImage: Blob,
): Promise<Blob> {
  return generateExaminationPdf(data, [{ earSide: data.earSide, blob: annotatedImage }])
}

export async function generateExaminationPdf(
  data: CombinedExaminationExportData | BilateralExaminationExportData,
  images: { earSide: EarSide; blob: Blob }[],
): Promise<Blob> {
  const ears = data.earSide === 'bilateral' ? data.ears : [data]
  const expectedSides: EarSide[] = data.earSide === 'bilateral' ? ['left', 'right'] : [data.earSide]

  if (
    ears.length !== expectedSides.length ||
    expectedSides.some((side) => ears.filter((ear) => ear.earSide === side).length !== 1) ||
    images.length !== ears.length ||
    ears.some((ear) => images.filter((image) => image.earSide === ear.earSide).length !== 1)
  ) {
    throw new Error('Missing or duplicate examination ears or annotated images.')
  }

  const { jsPDF } = await import('jspdf')

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  const contentWidth = pageWidth - PAGE_MARGIN * 2
  const contentBottom = pageHeight - FOOTER_HEIGHT

  const { information, audiometry } = data
  const { patient } = information

  const patientSex =
    PATIENT_SEX_OPTIONS.find((option) => option.value === patient.sex)?.label ?? 'Not recorded'

  const patientAge =
    patient.age === null
      ? 'Not recorded'
      : `${patient.age} ${patient.age === 1 ? patient.ageUnit.slice(0, -1) : patient.ageUnit}`

  const earLabel = (side: EarSide) => (side === 'left' ? 'Left ear (AS)' : 'Right ear (AD)')
  const examinationLabel = data.earSide === 'bilateral' ? 'Bilateral (AU)' : earLabel(data.earSide)

  const generatedAt =
    new Date(data.exportedAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

  let y = PAGE_MARGIN
  let pageContentTop = PAGE_MARGIN

  pdf.setProperties({
    title: 'OtoMeasure Examination Report',
    subject: 'Tympanic membrane perforation measurement',
    author: 'OtoMeasure',
    creator: 'OtoMeasure',
  })

  function drawHeader(continued = false) {
    const headerTop = y - 5.5
    const headerTextX = PAGE_MARGIN + HEADER_LOGO_SIZE + HEADER_LOGO_GAP

    pdf.addImage(
      otomeasureReportLogo,
      'PNG',
      PAGE_MARGIN,
      headerTop,
      HEADER_LOGO_SIZE,
      HEADER_LOGO_SIZE,
      'otomeasure-logo',
    )

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(20)
    pdf.setTextColor(COLORS.primary)

    pdf.text('OtoMeasure', headerTextX, y)

    y += 5

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.muted)

    pdf.text('Tympanic Membrane Analysis', headerTextX, y)

    y += 5

    pdf.setDrawColor(COLORS.primary)
    pdf.setLineWidth(0.5)

    pdf.line(PAGE_MARGIN, y, pageWidth - PAGE_MARGIN, y)

    y += 9

    if (!continued) {
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(14)
      pdf.setTextColor(COLORS.foreground)
      pdf.text('Examination Report', PAGE_MARGIN, y)
      y += 8
    }
    pageContentTop = y
  }

  function startPage() {
    pdf.addPage()
    y = PAGE_MARGIN
    drawHeader(true)
  }

  function ensureSpace(requiredHeight: number) {
    if (y + requiredHeight <= contentBottom) {
      return false
    }

    startPage()
    return true
  }

  function drawSectionTitle(title: string, advance = SECTION_TITLE_HEIGHT) {
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.setTextColor(COLORS.primary)
    pdf.text(title, PAGE_MARGIN, y)
    y += advance
  }

  function drawField(label: string, value: string, x: number, top: number, width: number) {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.muted)
    pdf.text(label, x, top)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.setTextColor(COLORS.foreground)
    const lines: string[] = pdf.splitTextToSize(value, width)
    pdf.text(lines, x, top + 5, { lineHeightFactor: 1.2 })
    return 5 + lines.length * 4.3
  }

  function drawFieldGrid(fields: { label: string; value: string }[], columns: number) {
    const gap = 6
    const width = (contentWidth - gap * (columns - 1)) / columns
    // Measure fields before rendering so longer values can wrap.
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    const heights = fields.map(({ value }) => 5 + pdf.splitTextToSize(value, width).length * 4.3)
    const rows = Math.ceil(fields.length / columns)
    const rowHeights = Array.from(
      { length: rows },
      (_, row) => Math.max(...heights.slice(row * columns, (row + 1) * columns)) + 2,
    )
    const height = rowHeights.reduce((sum, rowHeight) => sum + rowHeight, 0)
    ensureSpace(height + 4)
    fields.forEach(({ label, value }, index) => {
      const row = Math.floor(index / columns)
      const top = y + rowHeights.slice(0, row).reduce((sum, rowHeight) => sum + rowHeight, 0)
      drawField(label, value, PAGE_MARGIN + (index % columns) * (width + gap), top, width)
    })
    y += height + 2
  }

  function drawDetailRow(label: string, value: string, x = PAGE_MARGIN, width = contentWidth) {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.setTextColor(COLORS.muted)

    pdf.text(label, x, y)

    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(COLORS.foreground)

    pdf.text(value, x + width, y, { align: 'right' })

    y += DETAIL_ROW_HEIGHT
  }

  function drawTextSection(title: string, text: string) {
    const hasNotes = Boolean(text.trim())
    const fontSize = 10
    const lineHeight = ((fontSize * 25.4) / 72) * 1.4
    const headingHeight = SECTION_TITLE_HEIGHT
    const sectionGap = SECTION_GAP
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(fontSize)
    const lines: string[] = (hasNotes ? text.trim() : 'Not recorded.')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .flatMap((paragraph) => (paragraph ? pdf.splitTextToSize(paragraph, contentWidth) : ['']))

    const sectionHeight = headingHeight + lines.length * lineHeight + sectionGap
    const freshPageCapacity = contentBottom - pageContentTop
    // Keep ordinary notes intact; only split sections too tall for a fresh page.
    ensureSpace(
      sectionHeight <= freshPageCapacity
        ? sectionHeight
        : headingHeight + Math.min(3, lines.length) * lineHeight + sectionGap,
    )

    let offset = 0
    while (offset < lines.length) {
      drawSectionTitle(offset === 0 ? title : `${title} (continued)`)
      let capacity = Math.floor((contentBottom - y - sectionGap) / lineHeight)
      const remaining = lines.length - offset
      if (remaining > capacity && remaining - capacity < 3 && capacity >= 6) {
        capacity -= 3 - (remaining - capacity)
      }
      if (capacity < 1) throw new Error('Unable to fit report notes on the page.')
      const count = Math.min(remaining, capacity)
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(fontSize)
      pdf.setTextColor(hasNotes ? COLORS.foreground : COLORS.muted)
      for (const line of lines.slice(offset, offset + count)) {
        pdf.text(line, PAGE_MARGIN, y)
        y += lineHeight
      }
      offset += count
      if (offset < lines.length) {
        ensureSpace(contentBottom - y + 1)
      }
    }
    y += sectionGap
  }

  function getAudiometryFields(result: EarAudiometryResult) {
    const classification =
      HEARING_CLASSIFICATION_OPTIONS.find((option) => option.value === result.classification)
        ?.label ?? 'Not assessed'
    const degree = hasHearingLoss(result.classification)
      ? (HEARING_LOSS_DEGREE_OPTIONS.find((option) => option.value === result.degree)?.label ??
        'Not specified')
      : 'Not applicable'

    return { classification, degree }
  }

  function drawAudiometry(side: EarSide) {
    const status =
      AUDIOMETRY_STATUS_OPTIONS.find((option) => option.value === audiometry.status)?.label ??
      'Not recorded'
    const performed = audiometry.status === 'performed'

    const assessed = audiometry[side].classification !== null
    const rowCount = performed ? (assessed ? 3 : 2) : 1
    const height = TABLE_TO_SECTION_GAP + SECTION_TITLE_HEIGHT + DETAIL_ROW_HEIGHT * rowCount

    if (ensureSpace(height)) {
      drawSectionTitle(`Ear findings - ${earLabel(side)} (continued)`)
    } else {
      y += TABLE_TO_SECTION_GAP
    }
    drawSectionTitle(`Audiometry examination - ${earLabel(side)}`)
    drawDetailRow('Audiometry status', status)

    if (performed) {
      const { classification, degree } = getAudiometryFields(audiometry[side])
      drawDetailRow('Hearing classification', classification)
      if (assessed) drawDetailRow('Degree of hearing loss', degree)
    }
  }

  function drawSeparator() {
    pdf.setDrawColor(COLORS.border)
    pdf.setLineWidth(0.25)

    pdf.line(PAGE_MARGIN, y, pageWidth - PAGE_MARGIN, y)

    y += SEPARATOR_GAP
  }

  function drawTableHeader() {
    pdf.setFillColor(COLORS.background)

    pdf.roundedRect(PAGE_MARGIN, y, contentWidth, TABLE_HEADER_HEIGHT, 1.5, 1.5, 'F')
    y += 5

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.muted)

    pdf.text('Annotation', PAGE_MARGIN + 3, y)

    pdf.text('Area (px²)', PAGE_MARGIN + contentWidth * 0.72, y, { align: 'right' })

    pdf.text('Percentage', pageWidth - PAGE_MARGIN - 3, y, { align: 'right' })

    y += TABLE_HEADER_HEIGHT
  }

  // Shared information is rendered once, at the start of the report.
  drawHeader()
  drawFieldGrid(
    [
      { label: 'Patient initials', value: patient.initials || 'Not recorded' },
      { label: 'Age', value: patientAge },
      { label: 'Sex', value: patientSex },
      { label: 'Examination date', value: information.examinationDate || 'Not recorded' },
      { label: 'Ear examined', value: examinationLabel },
      { label: 'Generated at', value: generatedAt },
    ],
    3,
  )
  drawSeparator()

  async function drawEar(ear: ExaminationExportData, annotatedImage: Blob) {
    const { measurement } = ear
    const label = earLabel(ear.earSide)

    const imageBytes = new Uint8Array(await annotatedImage.arrayBuffer())
    const imageProperties = pdf.getImageProperties(imageBytes)

    if (imageProperties.width !== ear.imageWidth || imageProperties.height !== ear.imageHeight) {
      throw new Error('The annotated image does not match the examination dimensions.')
    }

    const imageScale = Math.min(
      EAR_IMAGE_COLUMN_WIDTH / ear.imageWidth,
      MAX_IMAGE_HEIGHT / ear.imageHeight,
    )
    const imageWidth = ear.imageWidth * imageScale
    const imageHeight = ear.imageHeight * imageScale
    const imageX = PAGE_MARGIN
    const measurementX = PAGE_MARGIN + EAR_IMAGE_COLUMN_WIDTH + EAR_COLUMN_GAP
    const measurementWidth = contentWidth - EAR_IMAGE_COLUMN_WIDTH - EAR_COLUMN_GAP
    const columnsHeight = Math.max(imageHeight + 9, 27 + 4 * DETAIL_ROW_HEIGHT)
    const breakdownStartHeight = SECTION_CONTENT_GAP + TABLE_HEADER_HEIGHT + 5 + TABLE_ROW_HEIGHT

    // Keep the image, metrics, and first breakdown row together.
    ensureSpace(SECTION_CONTENT_GAP + columnsHeight + SECTION_GAP + breakdownStartHeight)
    drawSectionTitle(`Otoscopic findings - ${label}`, SECTION_CONTENT_GAP)

    const columnsTop = y

    pdf.addImage(
      imageBytes,
      'PNG',
      imageX,
      columnsTop,
      imageWidth,
      imageHeight,
      `ear-${ear.earSide}`,
    )

    y = columnsTop + imageHeight + 6
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.muted)
    const legendX = imageX + 1.2
    const perforationLegendX = legendX + 4 + pdf.getTextWidth('Membrane') + 7

    pdf.setFillColor(ANNOTATION_COLORS.membrane)
    pdf.circle(legendX, y - 1, 1.2, 'F')
    pdf.text('Membrane', legendX + 4, y)
    pdf.setFillColor(ANNOTATION_COLORS.perforation)
    pdf.circle(perforationLegendX, y - 1, 1.2, 'F')
    pdf.text('Perforation', perforationLegendX + 4, y)

    // Prominent percentages without large background cards.
    const metricWidth = measurementWidth / 2
    const metrics = [
      {
        label: 'Total perforation',
        value: measurement.perforationPercentage,
        color: COLORS.primary,
      },
      {
        label: 'Remaining membrane',
        value: measurement.remainingPercentage,
        color: COLORS.foreground,
      },
    ]
    metrics.forEach((metric, index) => {
      const x = measurementX + index * metricWidth
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(9)
      pdf.setTextColor(COLORS.muted)
      pdf.text(metric.label, x, columnsTop + 4)
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(index === 0 ? 23 : 19)
      pdf.setTextColor(metric.color)
      pdf.text(formatPercentage(metric.value), x, columnsTop + 14)
    })

    y = columnsTop + 19
    pdf.setFillColor(ANNOTATION_COLORS.membrane)
    pdf.rect(measurementX, y, measurementWidth, 2, 'F')
    const perforationWidth = measurementWidth * (measurement.perforationPercentage / 100)
    if (perforationWidth > 0) {
      pdf.setFillColor(ANNOTATION_COLORS.perforation)
      pdf.rect(measurementX, y, perforationWidth, 2, 'F')
    }
    y += 8
    drawDetailRow(
      'Membrane area',
      formatArea(measurement.membraneArea),
      measurementX,
      measurementWidth,
    )
    drawDetailRow(
      'Perforated area',
      formatArea(measurement.perforatedArea),
      measurementX,
      measurementWidth,
    )
    drawDetailRow(
      'Remaining area',
      formatArea(measurement.remainingArea),
      measurementX,
      measurementWidth,
    )
    drawDetailRow(
      'Perforation count',
      String(measurement.perforationCount),
      measurementX,
      measurementWidth,
    )

    y = columnsTop + columnsHeight + SECTION_GAP

    // Individual perforation breakdown.
    if (ensureSpace(breakdownStartHeight)) {
      drawSectionTitle(`Otoscopic findings - ${label} (continued)`)
    }

    drawSectionTitle('Perforation breakdown', SECTION_CONTENT_GAP)
    drawTableHeader()

    for (const perforation of measurement.perforations) {
      if (ensureSpace(TABLE_ROW_HEIGHT)) {
        drawSectionTitle(`Otoscopic findings - ${label} (continued)`)
        drawSectionTitle('Perforation breakdown (continued)', SECTION_CONTENT_GAP)
        drawTableHeader()
      }

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(9)
      pdf.setTextColor(COLORS.foreground)

      const annotationLabel = getAnnotationLabel(perforation.annotationId, ear.annotations)

      pdf.text(annotationLabel, PAGE_MARGIN + 3, y)

      pdf.text(
        formatArea(perforation.area).replace(' px²', ''),
        PAGE_MARGIN + contentWidth * 0.72,
        y,
        { align: 'right' },
      )

      pdf.text(formatPercentage(perforation.percentage), pageWidth - PAGE_MARGIN - 3, y, {
        align: 'right',
      })

      y += 3

      pdf.setDrawColor(COLORS.border)
      pdf.setLineWidth(0.15)

      pdf.line(PAGE_MARGIN, y, pageWidth - PAGE_MARGIN, y)

      y += TABLE_ROW_HEIGHT - 3
    }
  }

  for (const side of expectedSides) {
    const ear = ears.find((record) => record.earSide === side)
    const image = images.find((record) => record.earSide === side)

    if (!ear || !image) throw new Error('Missing examination ear or annotated image.')

    if (side !== expectedSides[0]) startPage()
    await drawEar(ear, image.blob)
    drawAudiometry(side)
  }

  // Shared notes always begin on their own page after all ear findings.
  startPage()
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(14)
  pdf.setTextColor(COLORS.foreground)
  pdf.text('Notes', PAGE_MARGIN, y)
  y += SECTION_TITLE_HEIGHT + 2
  drawTextSection('Examination notes', information.notes)
  drawTextSection('Audiometry notes', audiometry.notes)

  // Measurement methodology and limitations.
  const methodology =
    'Measurements are calculated from manually outlined projected two-dimensional image areas, not physical membrane surface areas. All completed annotations are included regardless of their visibility in the workspace. Measurement accuracy depends on image quality and annotation accuracy. Clinical validation is required before clinical reliance.'

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)

  const methodologyLines: string[] = pdf.splitTextToSize(methodology, contentWidth)

  const methodologyLineHeight = ((9 * 25.4) / 72) * 1.4
  const methodologyHeight = methodologyLines.length * methodologyLineHeight

  ensureSpace(methodologyHeight + 12)

  drawSectionTitle('Methodology and limitations')

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  pdf.setTextColor(COLORS.muted)

  pdf.text(methodologyLines, PAGE_MARGIN, y, { lineHeightFactor: 1.4 })

  // Footer and page numbering.
  const pageCount = pdf.getNumberOfPages()

  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page)

    const footerY = pageHeight - 14

    pdf.setDrawColor(COLORS.border)
    pdf.setLineWidth(0.25)

    pdf.line(PAGE_MARGIN, footerY - 5, pageWidth - PAGE_MARGIN, footerY - 5)

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(COLORS.muted)

    pdf.text('Generated by OtoMeasure', PAGE_MARGIN, footerY)

    pdf.text(`${page} / ${pageCount}`, pageWidth - PAGE_MARGIN, footerY, { align: 'right' })

    pdf.text('Clinical validation required before clinical reliance.', PAGE_MARGIN, footerY + 5)
  }

  return pdf.output('blob')
}
