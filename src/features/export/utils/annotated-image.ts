import { ANNOTATION_COLORS } from '@/features/annotation/constants/annotation'
import type { Annotation } from '@/features/annotation/types/annotation'

import type { ExaminationExportData } from '../types/export'

const MIN_STROKE_WIDTH = 1
const STROKE_WIDTH_RATIO = 0.003
const FILL_OPACITY = 0.1

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)

    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Unable to load the examination image.'))
    }

    image.src = objectUrl
  })
}

function drawAnnotation(
  context: CanvasRenderingContext2D,
  annotation: Annotation,
  strokeWidth: number,
) {
  const color = ANNOTATION_COLORS[annotation.target]

  context.save()

  context.strokeStyle = color
  context.fillStyle = color
  context.lineWidth = strokeWidth
  context.lineCap = 'round'
  context.lineJoin = 'round'

  context.beginPath()

  if (annotation.type === 'ellipse') {
    context.ellipse(
      annotation.center.x,
      annotation.center.y,
      annotation.radiusX,
      annotation.radiusY,
      0,
      0,
      Math.PI * 2,
    )
  } else {
    const [firstPoint, ...remainingPoints] = annotation.points

    if (!firstPoint) {
      context.restore()
      return
    }

    context.moveTo(firstPoint.x, firstPoint.y)

    for (const point of remainingPoints) {
      context.lineTo(point.x, point.y)
    }
  }

  context.closePath()

  context.globalAlpha = FILL_OPACITY
  context.fill()

  context.globalAlpha = 1
  context.stroke()

  context.restore()
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Unable to generate the annotated image.'))
        return
      }

      resolve(blob)
    }, 'image/png')
  })
}

export async function generateAnnotatedImage(
  file: File,
  data: ExaminationExportData,
): Promise<Blob> {
  const image = await loadImage(file)

  if (image.naturalWidth !== data.imageWidth || image.naturalHeight !== data.imageHeight) {
    throw new Error('The image dimensions do not match the examination data.')
  }

  const canvas = document.createElement('canvas')

  canvas.width = data.imageWidth
  canvas.height = data.imageHeight

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Unable to initialize the export canvas.')
  }

  try {
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const strokeWidth = Math.max(
      MIN_STROKE_WIDTH,
      Math.min(canvas.width, canvas.height) * STROKE_WIDTH_RATIO,
    )

    const membranes = data.annotations.filter((annotation) => annotation.target === 'membrane')

    const perforations = data.annotations.filter(
      (annotation) => annotation.target === 'perforation',
    )

    for (const annotation of [...membranes, ...perforations]) {
      drawAnnotation(context, annotation, strokeWidth)
    }

    return await canvasToBlob(canvas)
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}
