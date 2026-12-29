export type AnnotationTarget = 'membrane' | 'perforation'

export type DrawingTool = 'select' | 'pan' | 'freehand' | 'polygon' | 'ellipse'

export type ResizeHandle =
  'top-left' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left'

export interface Point {
  x: number
  y: number
}

interface BaseAnnotation {
  id: string
  target: AnnotationTarget
}

export interface PathAnnotation extends BaseAnnotation {
  type: 'freehand' | 'polygon'
  points: Point[]
}

export interface EllipseAnnotation extends BaseAnnotation {
  type: 'ellipse'
  center: Point
  radiusX: number
  radiusY: number
}

export type Annotation = PathAnnotation | EllipseAnnotation

export interface AnnotationTransformationPreview {
  source: Annotation[]
  annotation: Annotation
}

export interface ViewportTransform {
  scale: number
  position: Point
}

export interface DraftHistoryState {
  isActive: boolean
  canUndo: boolean
  canRedo: boolean
}

export interface DraftHistoryActions {
  undo: () => void
  redo: () => void
}
