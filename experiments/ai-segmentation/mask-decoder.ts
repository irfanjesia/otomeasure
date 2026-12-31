import * as ort from 'onnxruntime-web'

import { type ImageTransform, transformImagePoint } from './image-preprocessing'

const MASK_SIZE = 256
const MASK_COUNT = 4
const MASK_PIXELS = MASK_SIZE * MASK_SIZE
const OUTPUT_SIZE = MASK_COUNT * MASK_PIXELS + MASK_COUNT

export interface SegmentationPrompt {
  x: number
  y: number
  label: 0 | 1
}

export interface DecodedMask {
  logits: Float32Array
  predictedIoU: number
  maskIndex: number
  decodingSeconds: number
}

export async function decodeMask(
  session: ort.InferenceSession,
  embedding: ort.Tensor,
  prompts: SegmentationPrompt[],
  transform: ImageTransform,
): Promise<DecodedMask> {
  if (prompts.length === 0) {
    throw new Error('At least one prompt is required.')
  }

  const pointData = new Float32Array((prompts.length + 1) * 3)

  for (const [index, prompt] of prompts.entries()) {
    if (
      !Number.isFinite(prompt.x) ||
      !Number.isFinite(prompt.y) ||
      prompt.x < 0 ||
      prompt.y < 0 ||
      prompt.x >= transform.originalWidth ||
      prompt.y >= transform.originalHeight ||
      (prompt.label !== 0 && prompt.label !== 1)
    ) {
      throw new Error('Invalid segmentation prompt.')
    }

    const point = transformImagePoint(prompt.x, prompt.y, transform)

    const offset = index * 3

    pointData[offset] = point.x
    pointData[offset + 1] = point.y
    pointData[offset + 2] = prompt.label
  }

  // MobileSAM requires exactly one padding point.
  pointData[pointData.length - 1] = -1

  const points = new ort.Tensor('float32', pointData, [1, prompts.length + 1, 3])

  let outputs: Awaited<ReturnType<ort.InferenceSession['run']>> | null = null

  try {
    const startedAt = performance.now()

    outputs = await session.run({
      embedding,
      points,
    })

    const decodingSeconds = Number(((performance.now() - startedAt) / 1000).toFixed(3))

    const masks = outputs.masks

    if (
      !masks ||
      masks.type !== 'float32' ||
      masks.dims.length !== 2 ||
      masks.dims[0] !== 1 ||
      masks.dims[1] !== OUTPUT_SIZE
    ) {
      throw new Error('Unexpected mask decoder output.')
    }

    const values = masks.data as Float32Array

    if (!values.every(Number.isFinite)) {
      throw new Error('Decoder produced non-finite values.')
    }

    const scores = values.subarray(MASK_COUNT * MASK_PIXELS)

    let maskIndex = 0

    if (prompts.length === 1) {
      maskIndex = 1

      for (let index = 2; index < MASK_COUNT; index++) {
        if (scores[index] > scores[maskIndex]) {
          maskIndex = index
        }
      }
    }

    const offset = maskIndex * MASK_PIXELS

    return {
      logits: values.slice(offset, offset + MASK_PIXELS),
      predictedIoU: scores[maskIndex],
      maskIndex,
      decodingSeconds,
    }
  } finally {
    points.dispose()

    if (outputs) {
      for (const tensor of Object.values(outputs)) {
        tensor.dispose()
      }
    }
  }
}
