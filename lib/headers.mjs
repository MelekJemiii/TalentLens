/** What the site may load and do. Pages are ready-made files, so their small start scripts are allowed by 'unsafe-inline'. */
export const securityHeaders = (dev = false) => [
  {
    key: 'Content-Security-Policy',
    value: Object.entries({
      'default-src': "'self'",
      'script-src': `'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${dev ? " 'unsafe-eval'" : ''}`,
      'style-src': "'self' 'unsafe-inline'",
      'img-src': "'self' data: blob:",
      // The model that compares by meaning comes from Hugging Face.
      'connect-src': "'self' blob: data: https://huggingface.co https://*.hf.co",
      'worker-src': "'self' blob:",
      'object-src': "'none'",
      'base-uri': "'none'",
      'form-action': "'self'",
      'frame-ancestors': "'none'",
    }).map(([k, v]) => `${k} ${v}`).join('; '),
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=(), payment=()' },
]
