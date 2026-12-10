import type { DrawingTool, Point } from './annotation'

export type AnnotationInputMode = 'standard' | 'pen-only'

export type PointerInputType = 'mouse' | 'pen' | 'touch' | 'unknown'

export type PointerInteraction = 'tool' | 'navigation' | 'ignore'

export interface AnnotationInputSettings {
  mode: AnnotationInputMode
}

export interface PointerInteractionContext {
  inputMode: AnnotationInputMode
  pointerType: PointerInputType
  isPenActive: boolean
  isPanMode: boolean
}

export interface ActiveToolPointer {
  pointerId: number
  pointerType: PointerInputType
  tool: DrawingTool
  position: Point
}
