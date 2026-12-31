import type { ModelAsset } from './model-config'

interface DownloadOptions {
  signal?: AbortSignal
  onProgress?: (loaded: number, total: number) => void
}

async function calculateSha256(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer)

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function downloadModelAsset(
  asset: ModelAsset,
  options: DownloadOptions = {},
): Promise<ArrayBuffer> {
  const { signal, onProgress } = options

  signal?.throwIfAborted()

  const response = await fetch(asset.url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal,
  })

  if (!response.ok) {
    throw new Error(`Failed to download ${asset.filename}: HTTP ${response.status}`)
  }

  if (!response.body) {
    throw new Error(`Missing response body: ${asset.filename}`)
  }

  const reader = response.body.getReader()
  const buffer = new ArrayBuffer(asset.bytes)
  const bytes = new Uint8Array(buffer)

  let loaded = 0

  try {
    onProgress?.(0, asset.bytes)

    while (true) {
      signal?.throwIfAborted()

      const { done, value } = await reader.read()

      if (done) break

      if (loaded + value.byteLength > asset.bytes) {
        throw new Error(`Unexpected file size: ${asset.filename}`)
      }

      bytes.set(value, loaded)
      loaded += value.byteLength

      onProgress?.(loaded, asset.bytes)
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined)
    throw error
  } finally {
    reader.releaseLock()
  }

  if (loaded !== asset.bytes) {
    throw new Error(`File size mismatch: ${asset.filename}`)
  }

  signal?.throwIfAborted()

  const checksum = await calculateSha256(buffer)

  signal?.throwIfAborted()

  if (checksum !== asset.sha256) {
    throw new Error(`Checksum mismatch: ${asset.filename}`)
  }

  return buffer
}
