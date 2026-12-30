import type { Annotation } from '@/features/annotation/types/annotation'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

export type EarSide = 'left' | 'right'

export type ExaminationSide = EarSide | 'bilateral'

export type ExaminationStep = 'setup' | 'otoscopy' | 'audiometry' | 'summary'

export interface ExaminationImageSource {
  file: File
  width: number
  height: number
}

// Crop bounds use integer pixels in the original decoded image.
export interface ImageCrop {
  x: number
  y: number
  width: number
  height: number
}

export interface ExaminationImagePreparation {
  original: ExaminationImageSource
  crop: ImageCrop
}

// The active image remains the coordinate space for annotation and export.
export interface ExaminationImage extends ExaminationImageSource {
  preparation?: ExaminationImagePreparation
}

export interface ExaminationData {
  earSide: EarSide | null
  image: ExaminationImage | null
}

export interface ReadyExamination {
  earSide: EarSide
  image: ExaminationImage
}

export interface BilateralExaminationSetup {
  earSide: 'bilateral'
  images: Record<EarSide, ExaminationImage>
}

export type ReadyExaminationSetup = ReadyExamination | BilateralExaminationSetup

export type PatientSex = 'male' | 'female' | 'other' | 'unknown'

export type PatientAgeUnit = 'years' | 'months'

export interface PatientInformation {
  initials: string
  age: number | null
  ageUnit: PatientAgeUnit
  sex: PatientSex | null
}

export interface ExaminationInformation {
  patient: PatientInformation
  examinationDate: string
  notes: string
}

export interface EarExaminationData {
  image: ExaminationImage | null
  annotations: Annotation[]
}

export interface BilateralExaminationData {
  information: ExaminationInformation
  ears: Record<EarSide, EarExaminationData>
  audiometry: AudiometryInformation
}
