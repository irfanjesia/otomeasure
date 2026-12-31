import * as ort from 'onnxruntime-web'

import { encodeImage } from './image-encoder'
import { preprocessImage } from './image-preprocessing'
import { initializeInferenceSession, inspectInferenceSession } from './inference-session'
import { decodeMask, type SegmentationPrompt } from './mask-decoder'
import { postprocessMask } from './mask-postprocessing'
import { renderMaskOverlay } from './mask-visualization'
import { MODEL_ASSETS, TOTAL_MODEL_BYTES } from './model-config'
import { downloadModelAsset } from './model-loader'
import { getImagePrompt, renderPromptMarkers } from './prompt-selection'

const button = document.querySelector<HTMLButtonElement>('#test-runtime')
const output = document.querySelector<HTMLPreElement>('#output')

ort.env.wasm.numThreads = 1

async function testRuntime() {
  if (!button || !output) return

  setPromptsLocked(true)

  button.disabled = true

  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true
  if (encodeButton) encodeButton.disabled = true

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
    if (encodeButton) encodeButton.disabled = !selectedImage

    setPromptsLocked(false)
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

  setPromptsLocked(true)

  const controller = new AbortController()
  downloadController = controller

  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)])

  downloadButton.disabled = true
  cancelButton.disabled = false

  if (button) button.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true
  if (encodeButton) encodeButton.disabled = true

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
    if (encodeButton) encodeButton.disabled = !selectedImage

    setPromptsLocked(false)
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

  setPromptsLocked(true)

  initializeButton.disabled = true
  downloadButton.disabled = true
  cancelButton.disabled = true

  if (button) button.disabled = true
  if (imageInput) imageInput.disabled = true
  if (preprocessButton) preprocessButton.disabled = true
  if (encodeButton) encodeButton.disabled = true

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
    if (encodeButton) encodeButton.disabled = !selectedImage

    setPromptsLocked(false)
  }
}

initializeButton?.addEventListener('click', () => {
  void initializeSessions()
})

const imageInput = document.querySelector<HTMLInputElement>('#image-input')
const imagePreview = document.querySelector<HTMLImageElement>('#image-preview')
const preprocessButton = document.querySelector<HTMLButtonElement>('#preprocess-image')
const maskPreview = document.querySelector<HTMLCanvasElement>('#mask-preview')

let selectedImage: File | null = null
let previewUrl: string | null = null

const promptPreview = document.querySelector<HTMLDivElement>('#prompt-preview')
const promptMarkers = document.querySelector<HTMLDivElement>('#prompt-markers')
const promptCount = document.querySelector<HTMLParagraphElement>('#prompt-count')
const undoPromptButton = document.querySelector<HTMLButtonElement>('#undo-prompt')
const clearPromptsButton = document.querySelector<HTMLButtonElement>('#clear-prompts')

const promptLabelInputs = document.querySelectorAll<HTMLInputElement>('input[name="prompt-label"]')

let prompts: SegmentationPrompt[] = []
let promptsLocked = false

function updatePromptControls() {
  const hasPositivePrompt = prompts.some((prompt) => prompt.label === 1)
  const disabled = promptsLocked || !selectedImage

  if (decodeButton) {
    decodeButton.disabled = disabled || !hasPositivePrompt
  }

  if (undoPromptButton) {
    undoPromptButton.disabled = disabled || prompts.length === 0
  }

  if (clearPromptsButton) {
    clearPromptsButton.disabled = disabled || prompts.length === 0
  }

  for (const input of promptLabelInputs) {
    input.disabled = disabled
  }

  if (imagePreview) {
    imagePreview.style.cursor = disabled ? 'default' : 'crosshair'
  }

  if (promptCount) {
    const positive = prompts.filter((prompt) => prompt.label === 1).length
    const negative = prompts.length - positive

    promptCount.textContent = `${prompts.length} points selected (${positive} positive, ${negative} negative)`
  }

  if (promptMarkers && imagePreview) {
    renderPromptMarkers(promptMarkers, imagePreview, prompts)
  }
}

function setPromptsLocked(locked: boolean) {
  promptsLocked = locked

  updatePromptControls()
}

function invalidateSegmentation() {
  clearMaskPreview()

  if (output) {
    output.textContent = 'Select at least one positive point, then decode the mask.'
  }

  updatePromptControls()
}

imagePreview?.addEventListener('click', (event) => {
  if (!selectedImage || promptsLocked) return

  const selectedLabel = document.querySelector<HTMLInputElement>(
    'input[name="prompt-label"]:checked',
  )

  const label = selectedLabel?.value === '0' ? 0 : 1

  const prompt = getImagePrompt(event, imagePreview, label)

  if (!prompt) return

  prompts.push(prompt)

  invalidateSegmentation()
})

undoPromptButton?.addEventListener('click', () => {
  if (promptsLocked || prompts.length === 0) return

  prompts.pop()

  invalidateSegmentation()
})

clearPromptsButton?.addEventListener('click', () => {
  if (promptsLocked) return

  prompts = []

  invalidateSegmentation()
})

function clearMaskPreview() {
  if (!maskPreview) return

  maskPreview.hidden = true
  maskPreview.width = 0
  maskPreview.height = 0
}

imageInput?.addEventListener('change', () => {
  selectedImage = imageInput.files?.[0] ?? null

  prompts = []

  clearMaskPreview()

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl)
    previewUrl = null
  }

  if (promptPreview) {
    promptPreview.hidden = !selectedImage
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

  if (encodeButton) {
    encodeButton.disabled = !selectedImage
  }

  invalidateSegmentation()
})

async function testImagePreprocessing() {
  if (!selectedImage || !preprocessButton || !output) return

  setPromptsLocked(true)

  preprocessButton.disabled = true

  if (imageInput) imageInput.disabled = true
  if (button) button.disabled = true
  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (encodeButton) encodeButton.disabled = true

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
    if (encodeButton) encodeButton.disabled = !selectedImage

    setPromptsLocked(false)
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

const encodeButton = document.querySelector<HTMLButtonElement>('#encode-image')
const decodeButton = document.querySelector<HTMLButtonElement>('#decode-mask')

async function testImageEncoding() {
  if (!selectedImage || !encodeButton || !output) return

  setPromptsLocked(true)

  encodeButton.disabled = true

  if (imageInput) imageInput.disabled = true
  if (button) button.disabled = true
  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (preprocessButton) preprocessButton.disabled = true

  updateProgress(0)

  let session: ort.InferenceSession | null = null
  let imageTensor: ort.Tensor | null = null
  let embedding: ort.Tensor | null = null

  try {
    output.textContent = 'Downloading and verifying encoder...'

    const buffer = await downloadModelAsset(MODEL_ASSETS.encoder, {
      signal: AbortSignal.timeout(180_000),
      onProgress: (loaded) => {
        const value = (loaded / MODEL_ASSETS.encoder.bytes) * 100

        if (progress) progress.value = value
        if (percentage) {
          percentage.textContent = `${Math.floor(value)}%`
        }
      },
    })

    output.textContent = 'Initializing encoder session...'

    const initialized = await initializeInferenceSession(buffer)

    session = initialized.session

    output.textContent = 'Preprocessing image...'

    const preprocessed = await preprocessImage(selectedImage)

    imageTensor = preprocessed.tensor

    output.textContent = 'Running image encoder inference...'

    const encoded = await encodeImage(session, imageTensor)

    embedding = encoded.embedding

    const values = embedding.data as Float32Array

    let minimum = Infinity
    let maximum = -Infinity
    let finite = true

    for (const value of values) {
      if (!Number.isFinite(value)) {
        finite = false
        break
      }

      minimum = Math.min(minimum, value)
      maximum = Math.max(maximum, value)
    }

    if (!finite) {
      throw new Error('Encoder produced non-finite values.')
    }

    output.textContent = JSON.stringify(
      {
        status: 'passed',
        executionProvider: 'wasm',
        initializationSeconds: initialized.initializationSeconds,
        preprocessingSeconds: preprocessed.preprocessingSeconds,
        encodingSeconds: encoded.encodingSeconds,
        transform: preprocessed.transform,
        embeddingType: embedding.type,
        embeddingDimensions: embedding.dims,
        embeddingElements: embedding.size,
        embeddingBytes: embedding.size * Float32Array.BYTES_PER_ELEMENT,
        embeddingMinimum: minimum,
        embeddingMaximum: maximum,
        embeddingFinite: finite,
      },
      null,
      2,
    )
  } catch (error) {
    output.textContent = error instanceof Error ? error.message : String(error)

    updateProgress(0)
  } finally {
    imageTensor?.dispose()
    embedding?.dispose()

    try {
      await session?.release()
    } catch (error) {
      console.warn('Encoder session cleanup failed:', error)
    }

    encodeButton.disabled = !selectedImage

    if (imageInput) imageInput.disabled = false
    if (button) button.disabled = false
    if (downloadButton) downloadButton.disabled = false
    if (initializeButton) initializeButton.disabled = false

    if (preprocessButton) {
      preprocessButton.disabled = !selectedImage
    }

    setPromptsLocked(false)
  }
}

encodeButton?.addEventListener('click', () => {
  void testImageEncoding()
})

async function testMaskDecoding() {
  if (
    !selectedImage ||
    !decodeButton ||
    !output ||
    promptsLocked ||
    !prompts.some((prompt) => prompt.label === 1)
  ) {
    return
  }

  const activePrompts = prompts.map((prompt) => ({ ...prompt }))

  setPromptsLocked(true)

  clearMaskPreview()

  if (imageInput) imageInput.disabled = true
  if (button) button.disabled = true
  if (downloadButton) downloadButton.disabled = true
  if (initializeButton) initializeButton.disabled = true
  if (preprocessButton) preprocessButton.disabled = true
  if (encodeButton) encodeButton.disabled = true

  updateProgress(0)

  let encoderSession: ort.InferenceSession | null = null
  let decoderSession: ort.InferenceSession | null = null

  let imageTensor: ort.Tensor | null = null
  let embedding: ort.Tensor | null = null

  let completedBytes = 0

  try {
    output.textContent = 'Downloading and verifying encoder...'

    const encoderBuffer = await downloadModelAsset(MODEL_ASSETS.encoder, {
      signal: AbortSignal.timeout(180_000),
      onProgress: (loaded) => {
        updateProgress(loaded)
      },
    })

    completedBytes += encoderBuffer.byteLength

    output.textContent = 'Initializing encoder session...'

    const encoder = await initializeInferenceSession(encoderBuffer)

    encoderSession = encoder.session

    output.textContent = 'Preprocessing image...'

    const preprocessed = await preprocessImage(selectedImage)

    imageTensor = preprocessed.tensor

    output.textContent = 'Running image encoder inference...'

    const encoded = await encodeImage(encoderSession, imageTensor)

    embedding = encoded.embedding

    output.textContent = 'Downloading and verifying decoder...'

    const decoderBuffer = await downloadModelAsset(MODEL_ASSETS.decoder, {
      signal: AbortSignal.timeout(180_000),
      onProgress: (loaded) => {
        updateProgress(completedBytes + loaded)
      },
    })

    output.textContent = 'Initializing decoder session...'

    const decoder = await initializeInferenceSession(decoderBuffer)

    decoderSession = decoder.session

    output.textContent = 'Running mask decoder inference...'

    const decoded = await decodeMask(
      decoderSession,
      embedding,
      activePrompts,
      preprocessed.transform,
    )

    output.textContent = 'Postprocessing segmentation mask...'

    const processedMask = postprocessMask(decoded.logits, preprocessed.transform)

    output.textContent = 'Rendering segmentation overlay...'

    if (maskPreview) {
      await renderMaskOverlay(maskPreview, selectedImage, processedMask)

      maskPreview.hidden = false
    }

    let minimum = Infinity
    let maximum = -Infinity
    let positivePixels = 0

    for (const value of decoded.logits) {
      minimum = Math.min(minimum, value)
      maximum = Math.max(maximum, value)

      if (value > 0) {
        positivePixels++
      }
    }

    output.textContent = JSON.stringify(
      {
        status: 'passed',
        executionProvider: 'wasm',
        encoderInitializationSeconds: encoder.initializationSeconds,
        decoderInitializationSeconds: decoder.initializationSeconds,
        preprocessingSeconds: preprocessed.preprocessingSeconds,
        encodingSeconds: encoded.encodingSeconds,
        decodingSeconds: decoded.decodingSeconds,
        transform: preprocessed.transform,
        prompts: activePrompts,
        promptCount: activePrompts.length,
        maskIndex: decoded.maskIndex,
        predictedIoU: decoded.predictedIoU,
        maskDimensions: [256, 256],
        maskElements: decoded.logits.length,
        maskMinimum: minimum,
        maskMaximum: maximum,
        maskFinite: decoded.logits.every(Number.isFinite),
        positivePixels,
        postprocessingSeconds: processedMask.postprocessingSeconds,
        restoredMaskDimensions: [processedMask.height, processedMask.width],
        restoredMaskElements: processedMask.data.length,
        restoredPositivePixels: processedMask.positivePixels,
      },
      null,
      2,
    )
  } catch (error) {
    clearMaskPreview()

    output.textContent = error instanceof Error ? error.message : String(error)

    updateProgress(0)
  } finally {
    imageTensor?.dispose()
    embedding?.dispose()

    const sessions = [encoderSession, decoderSession].filter(
      (session): session is ort.InferenceSession => session !== null,
    )

    const cleanup = await Promise.allSettled(sessions.map((session) => session.release()))

    for (const result of cleanup) {
      if (result.status === 'rejected') {
        console.warn('Session cleanup failed:', result.reason)
      }
    }

    if (imageInput) imageInput.disabled = false
    if (button) button.disabled = false
    if (downloadButton) downloadButton.disabled = false
    if (initializeButton) initializeButton.disabled = false
    if (preprocessButton) preprocessButton.disabled = !selectedImage
    if (encodeButton) encodeButton.disabled = !selectedImage

    setPromptsLocked(false)
  }
}

decodeButton?.addEventListener('click', () => {
  void testMaskDecoding()
})

updatePromptControls()
