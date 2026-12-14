import type { EarSide } from '@/features/examination/types/examination'

import { generateAnnotatedImage } from './annotated-image'

import type { BilateralExaminationExportData, ExaminationExportData } from '../types/export'

export async function generateExaminationImages(
  data: ExaminationExportData | BilateralExaminationExportData,
  files: Partial<Record<EarSide, File>>,
): Promise<{ earSide: EarSide; blob: Blob }[]> {
  const ears = data.earSide === 'bilateral' ? data.ears : [data]
  const sources = ears.map((ear) => {
    const file = files[ear.earSide]

    if (!file || file.name !== ear.imageName) {
      throw new Error(`Missing or mismatched examination image for the ${ear.earSide} ear.`)
    }

    return { ear, file }
  })

  const images: { earSide: EarSide; blob: Blob }[] = []

  for (const { ear, file } of sources) {
    images.push({ earSide: ear.earSide, blob: await generateAnnotatedImage(file, ear) })
  }

  return images
}
