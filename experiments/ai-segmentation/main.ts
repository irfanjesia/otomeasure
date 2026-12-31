import * as ort from 'onnxruntime-web'

import { MODEL_ASSETS, TOTAL_MODEL_BYTES } from './model-config'
import { downloadModelAsset } from './model-loader'

const button = document.querySelector<HTMLButtonElement>('#test-runtime')
const output = document.querySelector<HTMLPreElement>('#output')

ort.env.wasm.numThreads = 1

async function testRuntime() {
  if (!button || !output) return

  button.disabled = true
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
  }
}

downloadButton?.addEventListener('click', () => {
  void downloadModels()
})

cancelButton?.addEventListener('click', () => {
  downloadController?.abort()
})
