import mammoth from 'mammoth'
import { NextRequest, NextResponse } from 'next/server'
// The package's index.js runs a self-test when bundled, so import the parser itself.
import pdf from 'pdf-parse/lib/pdf-parse.js'
import { DOCX, isBomb, typeOf } from '@/lib/files'
import { hasAi } from '@/lib/llm'
import { fromElsewhere, getClientIP, rateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_SIZE = 5 * 1024 * 1024
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

/** Is AI available on this server? */
export const GET = () => NextResponse.json({ ai: hasAi() })

/** Reads the text of a PDF or a Word file. Nothing is stored. */
export async function POST(request: NextRequest) {
  if (fromElsewhere(request)) return fail('Not allowed.', 403)
  if (!rateLimit(`read:${getClientIP(request)}`, 30, 60 * 60_000)) return fail('That is a lot of files. Try again in an hour.', 429)
  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return fail('Choose a PDF or a Word file first.', 400)
  if (file.size > MAX_SIZE) return fail('The file is over 5 MB. Export a lighter one.', 413)
  const buffer = Buffer.from(await file.arrayBuffer())
  const type = typeOf(buffer)
  const word = type === DOCX
  if (type !== 'application/pdf' && !word) return fail('Use a PDF or a Word file (.docx).', 415)
  if (isBomb(buffer, type)) return fail('This file is too big once it is opened. Export it again.', 413)
  try {
    const raw = word ? (await mammoth.extractRawText({ buffer })).value.replace(/\n{2,}/g, '\n') : (await pdf(buffer)).text
    const text = raw.trim().slice(0, 30_000)
    if (text.length < 80) return fail('No text was found, so a recruiter\'s software would see an empty page. The file may be a picture: export it from your editor instead.', 422)
    return NextResponse.json({ text })
  } catch {
    return fail('This file is damaged or protected by a password.', 422)
  }
}
