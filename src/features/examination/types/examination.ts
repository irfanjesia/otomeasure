import type { Annotation } from '@/features/annotation/types/annotation'
import type { AudiometryInformation } from '@/features/audiometry/types/audiometry'

export type EarSide = 'left' | 'right'

export type ExaminationStep = 'setup' | 'otoscopy' | 'audiometry' | 'summary'

export interface ExaminationImage {
  file: File
  width: number
  height: number
}

export interface ExaminationData {
  earSide: EarSide | null
  image: ExaminationImage | null
}

export interface ReadyExamination {
  earSide: EarSide
  image: ExaminationImage
}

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

/** An ear can be examined independently without requiring the opposite ear. */
export interface EarExaminationData {
  image: ExaminationImage | null
  annotations: Annotation[]
}

/** One patient encounter with independent otoscopic findings for each ear. */
export interface BilateralExaminationData {
  information: ExaminationInformation
  ears: Record<EarSide, EarExaminationData>
  audiometry: AudiometryInformation
}
