import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { rewriteLines, writeLetter, writeQuestions } from '@/lib/assistant'
import { hasAi } from '@/lib/llm'
import { getClientIP, rateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const maxDuration = 60

const resume = z.string().min(80).max(30_000)
const job = z.string().min(60).max(20_000)
const Body = z.discriminatedUnion('task', [
  z.object({ task: z.literal('rewrite'), resume, lines: z.array(z.object({ id: z.number().int().min(0), text: z.string().min(5).max(700) })).min(1).max(8) }),
  z.object({ task: z.literal('letter'), resume, job }),
  z.object({ task: z.literal('questions'), resume, job }),
])
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  if (!hasAi()) return fail('AI is not set up on this server.', 503)
  if (!rateLimit(`assistant:${getClientIP(request)}`, 20, 60 * 60_000).allowed) return fail('You have reached the limit for this hour. Try again later.', 429)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return fail('Add your resume, and a job offer of at least a few lines.', 400)

  const { data } = body
  const result = data.task === 'rewrite' ? await rewriteLines(data.lines, data.resume) : data.task === 'letter' ? await writeLetter(data.resume, data.job) : await writeQuestions(data.resume, data.job)
  return result ? NextResponse.json({ result }) : fail('The AI did not give a usable answer. Try again in a moment.', 502)
}
