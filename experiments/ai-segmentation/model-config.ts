const MODEL_REPOSITORY = 'comet3d/mobile-sam-onnx'
const MODEL_REVISION = '4b24ff094257737e02352ddb264b6abc9d39dfdf'

const MODEL_BASE_URL = `https://huggingface.co/${MODEL_REPOSITORY}/resolve/${MODEL_REVISION}`

export interface ModelAsset {
  filename: string
  url: string
  bytes: number
  sha256: string
}

export const MODEL_ASSETS = {
  encoder: {
    filename: 'mobile-sam-encoder.onnx',
    url: `${MODEL_BASE_URL}/mobile-sam-encoder.onnx`,
    bytes: 27_982_937,
    sha256: 'bee5fb7c94907c8c43677502d4511cd64c58bd9d18038e1735e45f2cf17f4792',
  },
  decoder: {
    filename: 'mobile-sam-decoder.onnx',
    url: `${MODEL_BASE_URL}/mobile-sam-decoder.onnx`,
    bytes: 16_462_477,
    sha256: '20b226be3b52997e60f321bc6f84f415aefa4ef2904dbf0d5e41973db154a6b9',
  },
} as const satisfies Record<string, ModelAsset>

export const TOTAL_MODEL_BYTES = MODEL_ASSETS.encoder.bytes + MODEL_ASSETS.decoder.bytes
