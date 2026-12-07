import { useState } from 'react'

import type { Annotation, AnnotationTarget } from '../types/annotation'

export function useAnnotations() {
  const [annotations, setAnnotations] = useState<Annotation[]>([])

  const membrane = annotations.find((annotation) => annotation.target === 'membrane') ?? null

  const perforations = annotations.filter((annotation) => annotation.target === 'perforation')

  function addAnnotation(annotation: Annotation) {
    setAnnotations((previous) => {
      if (annotation.target === 'membrane') {
        if (previous.some((item) => item.target === 'membrane')) {
          return previous
        }
      }

      return [...previous, annotation]
    })
  }

  function removeAnnotation(id: string) {
    setAnnotations((previous) => previous.filter((annotation) => annotation.id !== id))
  }

  function clearAnnotations() {
    setAnnotations([])
  }

  function getAnnotationsByTarget(target: AnnotationTarget) {
    return annotations.filter((annotation) => annotation.target === target)
  }

  return {
    annotations,
    membrane,
    perforations,
    addAnnotation,
    removeAnnotation,
    clearAnnotations,
    getAnnotationsByTarget,
  }
}
