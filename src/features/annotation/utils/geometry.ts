import type { Annotation, Point, ResizeHandle } from '../types/annotation'

export function flattenPoints(points: Point[]): number[] {
  return points.flatMap(({ x, y }) => [x, y])
}

export function getPointDistance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

export function isPointInsideImage(point: Point, width: number, height: number): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= width && point.y <= height
}

export function getPolygonArea(points: Point[]): number {
  if (points.length < 3) return 0

  const origin = points[0]

  let area = 0

  for (let index = 0; index < points.length; index++) {
    const current = points[index]
    const next = points[(index + 1) % points.length]

    const currentX = current.x - origin.x
    const currentY = current.y - origin.y

    const nextX = next.x - origin.x
    const nextY = next.y - origin.y

    area += currentX * nextY - nextX * currentY
  }

  return Math.abs(area) / 2
}

export function getEllipseGeometry(start: Point, end: Point, constrainToCircle = false) {
  let deltaX = end.x - start.x
  let deltaY = end.y - start.y

  if (constrainToCircle) {
    const diameter = Math.min(Math.abs(deltaX), Math.abs(deltaY))

    deltaX = Math.sign(deltaX) * diameter
    deltaY = Math.sign(deltaY) * diameter
  }

  return {
    center: {
      x: start.x + deltaX / 2,
      y: start.y + deltaY / 2,
    },
    radiusX: Math.abs(deltaX) / 2,
    radiusY: Math.abs(deltaY) / 2,
  }
}

export function getEllipseArea(radiusX: number, radiusY: number): number {
  return Math.PI * radiusX * radiusY
}

export function getAnnotationArea(annotation: Annotation): number {
  if (annotation.type === 'ellipse') {
    return getEllipseArea(annotation.radiusX, annotation.radiusY)
  }

  return getPolygonArea(annotation.points)
}

export function getAnnotationBounds(annotation: Annotation) {
  if (annotation.type === 'ellipse') {
    return {
      x: annotation.center.x - annotation.radiusX,
      y: annotation.center.y - annotation.radiusY,
      width: annotation.radiusX * 2,
      height: annotation.radiusY * 2,
    }
  }

  if (annotation.points.length === 0) {
    return {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const point of annotation.points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)

    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

export function translateAnnotation(annotation: Annotation, delta: Point): Annotation {
  if (annotation.type === 'ellipse') {
    return {
      ...annotation,
      center: {
        x: annotation.center.x + delta.x,
        y: annotation.center.y + delta.y,
      },
    }
  }

  return {
    ...annotation,
    points: annotation.points.map((point) => ({
      x: point.x + delta.x,
      y: point.y + delta.y,
    })),
  }
}

export function constrainAnnotationTranslation(
  annotation: Annotation,
  delta: Point,
  imageWidth: number,
  imageHeight: number,
): Point {
  const bounds = getAnnotationBounds(annotation)

  const minX = -bounds.x
  const minY = -bounds.y

  const maxX = imageWidth - bounds.x - bounds.width
  const maxY = imageHeight - bounds.y - bounds.height

  return {
    x: minX <= maxX ? Math.min(maxX, Math.max(minX, delta.x)) : 0,
    y: minY <= maxY ? Math.min(maxY, Math.max(minY, delta.y)) : 0,
  }
}

export function getResizeHandlePositions(annotation: Annotation): Record<ResizeHandle, Point> {
  const { x, y, width, height } = getAnnotationBounds(annotation)

  return {
    'top-left': {
      x,
      y,
    },
    top: {
      x: x + width / 2,
      y,
    },
    'top-right': {
      x: x + width,
      y,
    },
    right: {
      x: x + width,
      y: y + height / 2,
    },
    'bottom-right': {
      x: x + width,
      y: y + height,
    },
    bottom: {
      x: x + width / 2,
      y: y + height,
    },
    'bottom-left': {
      x,
      y: y + height,
    },
    left: {
      x,
      y: y + height / 2,
    },
  }
}

export function resizeAnnotation(
  annotation: Annotation,
  handle: ResizeHandle,
  delta: Point,
  imageWidth: number,
  imageHeight: number,
  minimumSize = 4,
  preserveAspectRatio = false,
): Annotation {
  const bounds = getAnnotationBounds(annotation)

  if (bounds.width <= 0 || bounds.height <= 0) {
    return annotation
  }

  const minWidth = Math.min(minimumSize, bounds.width)
  const minHeight = Math.min(minimumSize, bounds.height)

  const clamp = (value: number, minimum: number, maximum: number) =>
    Math.min(maximum, Math.max(minimum, value))

  const resizeLeft = handle.includes('left')
  const resizeRight = handle.includes('right')
  const resizeTop = handle.includes('top')
  const resizeBottom = handle.includes('bottom')

  const isCornerHandle = (resizeLeft || resizeRight) && (resizeTop || resizeBottom)

  let left = bounds.x
  let top = bounds.y
  let right = bounds.x + bounds.width
  let bottom = bounds.y + bounds.height

  if (preserveAspectRatio && isCornerHandle) {
    const anchorX = resizeLeft ? right : left
    const anchorY = resizeTop ? bottom : top

    const directionX = resizeLeft ? -1 : 1
    const directionY = resizeTop ? -1 : 1

    const requestedWidth = bounds.width + delta.x * directionX
    const requestedHeight = bounds.height + delta.y * directionY

    const widthScale = requestedWidth / bounds.width
    const heightScale = requestedHeight / bounds.height

    const requestedScale =
      Math.abs(widthScale - 1) >= Math.abs(heightScale - 1) ? widthScale : heightScale

    const minimumScale = Math.max(minWidth / bounds.width, minHeight / bounds.height)

    const maximumWidth = resizeLeft ? anchorX : imageWidth - anchorX

    const maximumHeight = resizeTop ? anchorY : imageHeight - anchorY

    const maximumScale = Math.min(maximumWidth / bounds.width, maximumHeight / bounds.height)

    if (maximumScale < minimumScale) {
      return annotation
    }

    const scale = clamp(requestedScale, minimumScale, maximumScale)

    const nextWidth = bounds.width * scale
    const nextHeight = bounds.height * scale

    left = resizeLeft ? anchorX - nextWidth : anchorX
    right = resizeLeft ? anchorX : anchorX + nextWidth

    top = resizeTop ? anchorY - nextHeight : anchorY
    bottom = resizeTop ? anchorY : anchorY + nextHeight
  } else {
    if (resizeLeft) {
      left = clamp(left + delta.x, 0, right - minWidth)
    }

    if (resizeRight) {
      right = clamp(right + delta.x, left + minWidth, imageWidth)
    }

    if (resizeTop) {
      top = clamp(top + delta.y, 0, bottom - minHeight)
    }

    if (resizeBottom) {
      bottom = clamp(bottom + delta.y, top + minHeight, imageHeight)
    }
  }

  const width = right - left
  const height = bottom - top

  const epsilon = 1e-6

  if (
    Math.abs(left - bounds.x) < epsilon &&
    Math.abs(top - bounds.y) < epsilon &&
    Math.abs(width - bounds.width) < epsilon &&
    Math.abs(height - bounds.height) < epsilon
  ) {
    return annotation
  }

  if (annotation.type === 'ellipse') {
    return {
      ...annotation,
      center: {
        x: left + width / 2,
        y: top + height / 2,
      },
      radiusX: width / 2,
      radiusY: height / 2,
    }
  }

  const scaleX = width / bounds.width
  const scaleY = height / bounds.height

  return {
    ...annotation,
    points: annotation.points.map((point) => ({
      x: left + (point.x - bounds.x) * scaleX,
      y: top + (point.y - bounds.y) * scaleY,
    })),
  }
}

export function movePolygonVertex(
  annotation: Annotation,
  vertexIndex: number,
  delta: Point,
  imageWidth: number,
  imageHeight: number,
): Annotation {
  if (annotation.type !== 'polygon') {
    return annotation
  }

  const point = annotation.points[vertexIndex]

  if (!point) {
    return annotation
  }

  const nextPoint: Point = {
    x: Math.max(0, Math.min(imageWidth, point.x + delta.x)),
    y: Math.max(0, Math.min(imageHeight, point.y + delta.y)),
  }

  if (point.x === nextPoint.x && point.y === nextPoint.y) {
    return annotation
  }

  return {
    ...annotation,
    points: annotation.points.map((item, index) => (index === vertexIndex ? nextPoint : item)),
  }
}

export function hasValidAnnotationGeometry(annotation: Annotation): boolean {
  const epsilon = 1e-6

  if (annotation.type === 'ellipse') {
    const { center, radiusX, radiusY } = annotation

    if (
      !Number.isFinite(center.x) ||
      !Number.isFinite(center.y) ||
      !Number.isFinite(radiusX) ||
      !Number.isFinite(radiusY) ||
      radiusX <= epsilon ||
      radiusY <= epsilon
    ) {
      return false
    }
  } else {
    if (annotation.points.length < 3) {
      return false
    }

    if (annotation.points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
      return false
    }
  }

  const area = getAnnotationArea(annotation)

  return Number.isFinite(area) && area > epsilon
}
