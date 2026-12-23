import { NextRequest, NextResponse } from 'next/server'
// The package's index.js runs a self-test when bundled, so import the parser itself.
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { analyzeWithAi } from '@/lib/ai'
import { analyzeWithRules } from '@/lib/rules'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_SIZE = 5 * 1024 * 1024

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const jobDescription = String(formData.get('jobDescription') ?? '').trim() || null

    if (!(file instanceof File)) return fail('No file provided', 400)
    if (file.size > MAX_SIZE) return fail('The file is too large. The limit is 5 MB.', 413)

    const buffer = Buffer.from(await file.arrayBuffer())
    if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') return fail('Please upload a PDF file.', 415)

    let text: string
    try {
      text = (await pdf(buffer)).text.trim()
    } catch {
      return fail('This PDF is damaged or protected and could not be read.', 422)
    }
    if (text.length < 30) return fail('No text found in this PDF. It may be a scan: export it from your editor instead.', 422)

    const apiKey = process.env.RAPIDAPI_KEY
    const ai = apiKey ? await analyzeWithAi(text, jobDescription, apiKey) : null
    return NextResponse.json(ai ?? analyzeWithRules(text, jobDescription))
  } catch (error) {
    console.error('Analysis error:', error)
    return fail('Unexpected server error.', 500)
  }
}
