export type EarSide = 'right' | 'left'

export interface ExaminationImage {
  file: File
  width: number
  height: number
}

export interface ExaminationData {
  earSide: EarSide | null
  image: ExaminationImage | null
}
