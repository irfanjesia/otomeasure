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

import type { CombinedExaminationExportData } from '../types/export'

const PAGE_MARGIN = 16
const FOOTER_HEIGHT = 25
const MAX_IMAGE_HEIGHT = 74
const HEADER_LOGO_SIZE = 11
const HEADER_LOGO_GAP = 3.5

const COLORS = {
  primary: '#07569D',
  foreground: '#172B42',
  muted: '#64748B',
  border: '#E2E8F0',
  background: '#F4F7FB',
  white: '#FFFFFF',
}

export async function generateMeasurementPdf(
  data: CombinedExaminationExportData,
  annotatedImage: Blob,
): Promise<Blob> {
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

  const { measurement, information, audiometry } = data
  const { patient } = information

  const patientSex =
    PATIENT_SEX_OPTIONS.find((option) => option.value === patient.sex)?.label ?? 'Not recorded'

  const patientAge =
    patient.age === null
      ? 'Not recorded'
      : `${patient.age} ${patient.age === 1 ? patient.ageUnit.slice(0, -1) : patient.ageUnit}`

  const earLabel = data.earSide === 'left' ? 'Left ear (AS)' : 'Right ear (AD)'

  const generatedAt =
    new Date(data.exportedAt).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

  let y = PAGE_MARGIN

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

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(14)
    pdf.setTextColor(COLORS.foreground)

    pdf.text(continued ? 'Examination Report (continued)' : 'Examination Report', PAGE_MARGIN, y)

    y += 8
  }

  function ensureSpace(requiredHeight: number) {
    if (y + requiredHeight <= contentBottom) {
      return false
    }

    pdf.addPage()

    y = PAGE_MARGIN

    drawHeader(true)

    return true
  }

  function drawSectionTitle(title: string) {
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.setTextColor(COLORS.foreground)

    pdf.text(title, PAGE_MARGIN, y)

    y += 7
  }

  function drawDetailRow(label: string, value: string) {
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.setTextColor(COLORS.muted)

    pdf.text(label, PAGE_MARGIN, y)

    pdf.setFont('helvetica', 'bold')
    pdf.setTextColor(COLORS.foreground)

    pdf.text(value, pageWidth - PAGE_MARGIN, y, { align: 'right' })

    y += 5
  }

  function drawTextSection(title: string, text: string) {
    const fontSize = 10
    const lineHeightFactor = 1.4
    const lineHeight = ((fontSize * 25.4) / 72) * lineHeightFactor

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(fontSize)

    const lines: string[] = pdf.splitTextToSize(text.trim() || 'Not recorded', contentWidth)

    ensureSpace(7 + lineHeight)
    drawSectionTitle(title)

    for (const line of lines) {
      if (ensureSpace(lineHeight)) {
        drawSectionTitle(`${title} (continued)`)
      }

      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(fontSize)
      pdf.setTextColor(COLORS.foreground)

      pdf.text(line, PAGE_MARGIN, y)

      y += lineHeight
    }

    y += 4
  }

  function drawEarAudiometry(label: string, result: EarAudiometryResult) {
    const classification =
      HEARING_CLASSIFICATION_OPTIONS.find((option) => option.value === result.classification)
        ?.label ?? 'Not assessed'

    const degree =
      HEARING_LOSS_DEGREE_OPTIONS.find((option) => option.value === result.degree)?.label ??
      'Not specified'

    ensureSpace(22)

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(10)
    pdf.setTextColor(COLORS.foreground)

    pdf.text(label, PAGE_MARGIN, y)

    y += 6

    drawDetailRow('Hearing classification', classification)

    if (hasHearingLoss(result.classification)) {
      drawDetailRow('Degree of hearing loss', degree)
    }

    y += 3
  }

  function drawSeparator() {
    pdf.setDrawColor(COLORS.border)
    pdf.setLineWidth(0.25)

    pdf.line(PAGE_MARGIN, y, pageWidth - PAGE_MARGIN, y)

    y += 5
  }

  function drawTableHeader() {
    pdf.setFillColor(COLORS.background)

    pdf.roundedRect(PAGE_MARGIN, y - 5, contentWidth, 8, 1.5, 1.5, 'F')

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.muted)

    pdf.text('Annotation', PAGE_MARGIN + 3, y)

    pdf.text('Area (px²)', PAGE_MARGIN + contentWidth * 0.72, y, { align: 'right' })

    pdf.text('Percentage', pageWidth - PAGE_MARGIN - 3, y, { align: 'right' })

    y += 8
  }

  // Report header and examination details.
  drawHeader()

  drawDetailRow('Examination date', information.examinationDate || 'Not recorded')
  drawDetailRow('Ear examined', earLabel)
  drawDetailRow('Image dimensions', `${data.imageWidth} x ${data.imageHeight} px`)
  drawDetailRow('Generated at', generatedAt)

  y += 3

  drawSeparator()

  // Patient information.
  ensureSpace(28)
  drawSectionTitle('Patient information')

  drawDetailRow('Patient initials', patient.initials || 'Not recorded')
  drawDetailRow('Age', patientAge)
  drawDetailRow('Sex', patientSex)

  y += 3

  drawSeparator()

  // Annotated image.
  ensureSpace(MAX_IMAGE_HEIGHT + 24)
  drawSectionTitle('Annotated image')

  const imageBytes = new Uint8Array(await annotatedImage.arrayBuffer())

  const imageProperties = pdf.getImageProperties(imageBytes)

  if (imageProperties.width !== data.imageWidth || imageProperties.height !== data.imageHeight) {
    throw new Error('The annotated image does not match the examination dimensions.')
  }

  const imageScale = Math.min(contentWidth / data.imageWidth, MAX_IMAGE_HEIGHT / data.imageHeight)

  const imageWidth = data.imageWidth * imageScale
  const imageHeight = data.imageHeight * imageScale

  const imageX = (pageWidth - imageWidth) / 2

  pdf.addImage(imageBytes, 'PNG', imageX, y, imageWidth, imageHeight)

  y += imageHeight + 6

  // Annotation legend.
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  pdf.setTextColor(COLORS.muted)

  const legendX = pageWidth / 2 - 38

  pdf.setFillColor(ANNOTATION_COLORS.membrane)
  pdf.circle(legendX, y - 1, 1.4, 'F')

  pdf.text('Membrane', legendX + 4, y)

  pdf.setFillColor(ANNOTATION_COLORS.perforation)
  pdf.circle(legendX + 43, y - 1, 1.4, 'F')

  pdf.text('Perforation', legendX + 47, y)

  y += 6

  drawSeparator()

  // Measurement summary.
  ensureSpace(66)

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(10)
  pdf.setTextColor(COLORS.muted)

  pdf.text('Total perforation', PAGE_MARGIN, y)

  y += 10

  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(30)
  pdf.setTextColor(COLORS.primary)

  pdf.text(formatPercentage(measurement.perforationPercentage), PAGE_MARGIN, y)

  y += 6

  // Perforation proportion bar.
  pdf.setFillColor(ANNOTATION_COLORS.membrane)

  pdf.rect(PAGE_MARGIN, y, contentWidth, 3, 'F')

  const perforationWidth = contentWidth * (measurement.perforationPercentage / 100)

  if (perforationWidth > 0) {
    pdf.setFillColor(ANNOTATION_COLORS.perforation)

    pdf.rect(PAGE_MARGIN, y, perforationWidth, 3, 'F')
  }

  y += 9

  drawDetailRow('Membrane area', formatArea(measurement.membraneArea))

  drawDetailRow('Perforated area', formatArea(measurement.perforatedArea))

  drawDetailRow('Remaining area', formatArea(measurement.remainingArea))

  drawDetailRow('Remaining percentage', formatPercentage(measurement.remainingPercentage))

  drawDetailRow('Perforation count', String(measurement.perforationCount))

  drawSeparator()

  // Individual perforation breakdown.
  ensureSpace(25)

  drawSectionTitle('Perforation breakdown')
  drawTableHeader()

  for (const perforation of measurement.perforations) {
    if (ensureSpace(8)) {
      drawSectionTitle('Perforation breakdown (continued)')
      drawTableHeader()
    }

    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(COLORS.foreground)

    const label = getAnnotationLabel(perforation.annotationId, data.annotations)

    pdf.text(label, PAGE_MARGIN + 3, y)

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

    y += 5
  }

  // Audiometry findings.
  y += 3

  ensureSpace(40)
  drawSeparator()
  drawSectionTitle('Audiometry examination')

  const audiometryStatus =
    AUDIOMETRY_STATUS_OPTIONS.find((option) => option.value === audiometry.status)?.label ??
    'Not recorded'

  drawDetailRow('Audiometry status', audiometryStatus)

  y += 3

  if (audiometry.status === 'performed') {
    drawEarAudiometry(earLabel, audiometry[data.earSide])
  }

  // Examiner-recorded notes.
  drawTextSection('Examination notes', information.notes)
  drawTextSection('Audiometry notes', audiometry.notes)

  // Measurement methodology and limitations.
  y += 3

  const methodology =
    'Measurements are calculated from manually outlined projected two-dimensional image areas, not physical membrane surface areas. All completed annotations are included regardless of their visibility in the workspace. Measurement accuracy depends on image quality and annotation accuracy. Clinical validation is required before clinical reliance.'

  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)

  const methodologyLines: string[] = pdf.splitTextToSize(methodology, contentWidth)

  const methodologyLineHeight = ((9 * 25.4) / 72) * 1.4
  const methodologyHeight = methodologyLines.length * methodologyLineHeight

  ensureSpace(methodologyHeight + 8)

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
