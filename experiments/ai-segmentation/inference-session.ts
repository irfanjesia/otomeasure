import * as ort from 'onnxruntime-web'

export async function initializeInferenceSession(buffer: ArrayBuffer) {
  const startedAt = performance.now()

  const session = await ort.InferenceSession.create(buffer, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  })

  return {
    session,
    initializationSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(2)),
  }
}

export function inspectInferenceSession(session: ort.InferenceSession) {
  return {
    inputNames: session.inputNames,
    outputNames: session.outputNames,
    inputMetadata: session.inputMetadata,
    outputMetadata: session.outputMetadata,
  }
}
