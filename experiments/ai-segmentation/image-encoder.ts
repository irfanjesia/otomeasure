import type * as ort from 'onnxruntime-web'

export interface EncodedImage {
  embedding: ort.Tensor
  encodingSeconds: number
}

export async function encodeImage(
  session: ort.InferenceSession,
  image: ort.Tensor,
): Promise<EncodedImage> {
  const startedAt = performance.now()

  const outputs = await session.run({ image })

  const embedding = outputs.embedding

  if (!embedding || embedding.type !== 'float32' || embedding.dims.join(',') !== '1,256,64,64') {
    for (const tensor of Object.values(outputs)) {
      tensor.dispose()
    }

    throw new Error('Unexpected image encoder output.')
  }

  return {
    embedding,
    encodingSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(3)),
  }
}
