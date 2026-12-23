import { NextRequest, NextResponse } from 'next/server'
// The package's index.js runs a self-test when bundled, so import the parser itself.
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { hasAi } from '@/lib/llm'
import { getClientIP, rateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_SIZE = 5 * 1024 * 1024
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

/** Is AI available on this server? */
export const GET = () => NextResponse.json({ ai: hasAi() })

/** Reads the text of a PDF. Nothing is stored. */
export async function POST(request: NextRequest) {
  if (!rateLimit(`read:${getClientIP(request)}`, 30, 60 * 60_000).allowed) return fail('That is a lot of files. Try again in an hour.', 429)
  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return fail('Choose a PDF first.', 400)
  if (file.size > MAX_SIZE) return fail('The file is over 5 MB. Export a lighter PDF.', 413)
  const buffer = Buffer.from(await file.arrayBuffer())
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') return fail('This is not a PDF. Export your resume as a PDF first.', 415)
  try {
    const text = (await pdf(buffer)).text.trim().slice(0, 30_000)
    if (text.length < 80) return fail('No text was found, so a recruiter\'s software would see an empty page. The PDF may be a picture: export it from your editor instead.', 422)
    return NextResponse.json({ text })
  } catch {
    return fail('This PDF is damaged or protected by a password.', 422)
  }
}
