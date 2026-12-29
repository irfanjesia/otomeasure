import type { Annotation, AnnotationTransformationPreview } from '../types/annotation'

export function getPreviewAnnotations(
  annotations: Annotation[],
  preview: AnnotationTransformationPreview | null,
): Annotation[] {
  if (!preview || preview.source !== annotations) return annotations

  const original = annotations.find((annotation) => annotation.id === preview.annotation.id)

  if (
    !original ||
    original === preview.annotation ||
    original.type !== preview.annotation.type ||
    original.target !== preview.annotation.target
  ) {
    return annotations
  }

  return annotations.map((annotation) =>
    annotation === original ? preview.annotation : annotation,
  )
}
