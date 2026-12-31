import * as ort from 'onnxruntime-web'

import { preprocessImage } from './image-preprocessing'
import { initializeInferenceSession, inspectInferenceSession } from './inference-session'
import { MODEL_ASSETS, TOTAL_MODEL_BYTES } from './model-config'
import { downloadModelAsset } from './model-loader'

const button = document.querySelector<HTMLButtonElement>('#test-runtime')
const output = document.querySelector<HTMLPreElement>('#output')

ort.env.wasm.numThreads = 1

async function testRuntime() {
  if (!button || !output) return

  button.disabled = true
  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true

  output.textContent = 'Checking runtime...'

  try {
    const tensor = new ort.Tensor('float32', new Float32Array([1, 2, 3, 4]), [1, 4])

    const adapter = navigator.gpu ? await navigator.gpu.requestAdapter() : null

    const result = {
      runtimeVersion: ort.env.versions.web,
      webAssembly: typeof WebAssembly !== 'undefined',
      webGPU: Boolean(adapter),
      wasmThreads: ort.env.wasm.numThreads,
      crossOriginIsolated: window.crossOriginIsolated,
      tensorType: tensor.type,
      tensorDimensions: tensor.dims,
      tensorData: Array.from(tensor.data),
    }

    output.textContent = JSON.stringify(result, null, 2)

    tensor.dispose()
  } catch (error) {
    output.textContent = error instanceof Error ? error.message : String(error)
  } finally {
    button.disabled = false

    if (downloadButton) downloadButton.disabled = false
    if (initializeButton) initializeButton.disabled = false
    if (imageInput) imageInput.disabled = false
    if (preprocessButton) preprocessButton.disabled = !selectedImage
  }
}

button?.addEventListener('click', () => {
  void testRuntime()
})

const downloadButton = document.querySelector<HTMLButtonElement>('#download-models')

const cancelButton = document.querySelector<HTMLButtonElement>('#cancel-download')

const progress = document.querySelector<HTMLProgressElement>('#download-progress')

const percentage = document.querySelector<HTMLSpanElement>('#download-percentage')

let downloadController: AbortController | null = null

function updateProgress(loaded: number) {
  const value = (loaded / TOTAL_MODEL_BYTES) * 100

  if (progress) progress.value = value
  if (percentage) {
    percentage.textContent = `${Math.floor(value)}%`
  }
}

async function downloadModels() {
  if (!downloadButton || !cancelButton || !output) return
  if (downloadController) return

  const controller = new AbortController()
  downloadController = controller

  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)])

  downloadButton.disabled = true
  cancelButton.disabled = false

  if (button) button.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true

  updateProgress(0)

  let completedBytes = 0
  const startedAt = performance.now()

  const results: {
    filename: string
    bytes: number
    verified: boolean
  }[] = []

  try {
    for (const asset of Object.values(MODEL_ASSETS)) {
      output.textContent = `Downloading and verifying ${asset.filename}...`

      const buffer = await downloadModelAsset(asset, {
        signal,
        onProgress: (loaded) => {
          updateProgress(completedBytes + loaded)
        },
      })

      completedBytes += buffer.byteLength

      results.push({
        filename: asset.filename,
        bytes: buffer.byteLength,
        verified: true,
      })
    }

    output.textContent = JSON.stringify(
      {
        status: 'passed',
        totalBytes: completedBytes,
        durationSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(2)),
        assets: results,
      },
      null,
      2,
    )
  } catch (error) {
    output.textContent = controller.signal.aborted
      ? 'Download cancelled.'
      : error instanceof Error
        ? error.message
        : String(error)

    updateProgress(0)
  } finally {
    downloadController = null
    downloadButton.disabled = false
    cancelButton.disabled = true

    if (button) button.disabled = false
    if (initializeButton) initializeButton.disabled = false
    if (imageInput) imageInput.disabled = false
    if (preprocessButton) preprocessButton.disabled = !selectedImage
  }
}

downloadButton?.addEventListener('click', () => {
  void downloadModels()
})

cancelButton?.addEventListener('click', () => {
  downloadController?.abort()
})

const initializeButton = document.querySelector<HTMLButtonElement>('#initialize-sessions')

async function initializeSessions() {
  if (!initializeButton || !downloadButton || !cancelButton || !output || downloadController) {
    return
  }

  initializeButton.disabled = true
  downloadButton.disabled = true
  cancelButton.disabled = true

  if (button) button.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true

  updateProgress(0)

  let completedBytes = 0

  const sessions: ort.InferenceSession[] = []
  const results = []

  const startedAt = performance.now()

  try {
    for (const [name, asset] of Object.entries(MODEL_ASSETS)) {
      output.textContent = `Downloading and verifying ${name}...`

      const buffer = await downloadModelAsset(asset, {
        signal: AbortSignal.timeout(180_000),
        onProgress: (loaded) => {
          updateProgress(completedBytes + loaded)
        },
      })

      completedBytes += buffer.byteLength

      output.textContent = `Initializing ${name} session...`

      const { session, initializationSeconds } = await initializeInferenceSession(buffer)

      sessions.push(session)

      results.push({
        model: name,
        initializationSeconds,
        ...inspectInferenceSession(session),
      })
    }

    output.textContent = JSON.stringify(
      {
        status: 'passed',
        executionProvider: 'wasm',
        wasmThreads: ort.env.wasm.numThreads,
        totalDurationSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(2)),
        sessions: results,
      },
      null,
      2,
    )
  } catch (error) {
    output.textContent = error instanceof Error ? error.message : String(error)

    updateProgress(0)
  } finally {
    const cleanup = await Promise.allSettled(sessions.map((session) => session.release()))

    for (const result of cleanup) {
      if (result.status === 'rejected') {
        console.warn('Session cleanup failed:', result.reason)
      }
    }

    initializeButton.disabled = false
    downloadButton.disabled = false

    if (button) button.disabled = false
    if (imageInput) imageInput.disabled = false
    if (preprocessButton) preprocessButton.disabled = !selectedImage
  }
}

initializeButton?.addEventListener('click', () => {
  void initializeSessions()
})

const imageInput = document.querySelector<HTMLInputElement>('#image-input')

const imagePreview = document.querySelector<HTMLImageElement>('#image-preview')

const preprocessButton = document.querySelector<HTMLButtonElement>('#preprocess-image')

let selectedImage: File | null = null
let previewUrl: string | null = null

imageInput?.addEventListener('change', () => {
  selectedImage = imageInput.files?.[0] ?? null

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl)
    previewUrl = null
  }

  if (imagePreview) {
    imagePreview.removeAttribute('src')
    imagePreview.hidden = true

    if (selectedImage) {
      previewUrl = URL.createObjectURL(selectedImage)

      imagePreview.src = previewUrl
      imagePreview.hidden = false
    }
  }

  if (preprocessButton) {
    preprocessButton.disabled = !selectedImage
  }
})

async function testImagePreprocessing() {
  if (!selectedImage || !preprocessButton || !output) return

  preprocessButton.disabled = true

  if (imageInput) imageInput.disabled = true
  if (button) button.disabled = true
  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true

  output.textContent = 'Preprocessing image...'

  let tensor: ort.Tensor | null = null

  try {
    const result = await preprocessImage(selectedImage)

    tensor = result.tensor

    output.textContent = JSON.stringify(
      {
        status: 'passed',
        preprocessingSeconds: result.preprocessingSeconds,
        transform: result.transform,
        tensorType: tensor.type,
        tensorDimensions: tensor.dims,
        tensorElements: tensor.size,
        tensorBytes: tensor.size * Float32Array.BYTES_PER_ELEMENT,
      },
      null,
      2,
    )
  } catch (error) {
    output.textContent = error instanceof Error ? error.message : String(error)
  } finally {
    tensor?.dispose()

    preprocessButton.disabled = !selectedImage

    if (imageInput) imageInput.disabled = false
    if (button) button.disabled = false
    if (downloadButton) downloadButton.disabled = false
    if (initializeButton) initializeButton.disabled = false
  }
}

preprocessButton?.addEventListener('click', () => {
  void testImagePreprocessing()
})

window.addEventListener('pagehide', () => {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl)
  }
})
