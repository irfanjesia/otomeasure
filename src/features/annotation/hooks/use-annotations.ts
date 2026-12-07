import { useReducer } from 'react'

import type { Annotation, AnnotationTarget } from '../types/annotation'

import { annotationHistoryReducer, initialAnnotationHistory } from '../utils/annotation-history'

export function useAnnotations() {
  const [history, dispatch] = useReducer(annotationHistoryReducer, initialAnnotationHistory)

  const annotations = history.present

  const membrane = annotations.find((annotation) => annotation.target === 'membrane') ?? null

  const perforations = annotations.filter((annotation) => annotation.target === 'perforation')

  const canUndo = history.past.length > 0

  const canRedo = history.future.length > 0

  function addAnnotation(annotation: Annotation) {
    dispatch({
      type: 'add',
      annotation,
    })
  }

  function updateAnnotation(annotation: Annotation) {
    dispatch({
      type: 'update',
      annotation,
    })
  }

  function removeAnnotation(id: string) {
    dispatch({
      type: 'remove',
      id,
    })
  }

  function clearAnnotations() {
    dispatch({
      type: 'clear',
    })
  }

  function undo() {
    dispatch({
      type: 'undo',
    })
  }

  function redo() {
    dispatch({
      type: 'redo',
    })
  }

  function getAnnotationsByTarget(target: AnnotationTarget) {
    return annotations.filter((annotation) => annotation.target === target)
  }

  return {
    annotations,
    membrane,
    perforations,

    canUndo,
    canRedo,

    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    clearAnnotations,
    getAnnotationsByTarget,

    undo,
    redo,
  }
}
