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
