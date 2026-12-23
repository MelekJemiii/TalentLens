// Serves the AI runtime from our own site instead of a CDN.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const transformers = createRequire(require.resolve('@huggingface/transformers'))
const dist = dirname(transformers.resolve('onnxruntime-web'))
mkdirSync('public/ort', { recursive: true })
for (const file of readdirSync(dist)) if (/^ort-wasm-simd-threaded.*\.(wasm|mjs)$/.test(file)) copyFileSync(join(dist, file), join('public/ort', file))
