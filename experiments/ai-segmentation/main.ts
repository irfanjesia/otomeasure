import * as ort from 'onnxruntime-web'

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
