'use client'
// Compares texts by meaning with a small AI model that runs in the browser. Nothing is sent anywhere.
import type { FeatureExtractionPipeline } from '@huggingface/transformers'

let model: Promise<FeatureExtractionPipeline> | undefined

export async function embed(texts: string[], onProgress?: (percent: number) => void): Promise<number[][]> {
  model ??= (async () => {
    const { env, pipeline } = await import('@huggingface/transformers')
    env.allowLocalModels = false
    env.backends.onnx.wasm!.wasmPaths = '/ort/'
    // 23 MB, kept by the browser after the first time. It works best in English.
    return pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
      dtype: 'q8',
      progress_callback: (p) => p.status === 'progress' && p.file.endsWith('.onnx') && onProgress?.(Math.round(p.progress)),
    })
  })()
  model.catch(() => (model = undefined)) // so that the person can try again
  const output = await (await model)(texts, { pooling: 'mean', normalize: true })
  return output.tolist()
}
