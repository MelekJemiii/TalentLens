import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { judgeAnswer, rewriteLines, writeLetter, writeQuestions } from '@/lib/assistant'
import { hasAi } from '@/lib/llm'
import { fromElsewhere, getClientIP, rateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const maxDuration = 60

const resume = z.string().min(80).max(30_000)
const job = z.string().min(60).max(20_000)
const Body = z.discriminatedUnion('task', [
  z.object({ task: z.literal('rewrite'), resume, lines: z.array(z.object({ id: z.number().int().min(0), text: z.string().min(5).max(700) })).min(1).max(8), style: z.enum(['clear', 'other', 'shorter']).optional() }),
  z.object({ task: z.literal('feedback'), resume, question: z.string().min(5).max(500), answer: z.string().min(10).max(4000) }),
  z.object({ task: z.literal('letter'), resume, job }),
  z.object({ task: z.literal('questions'), resume, job }),
])
const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  if (fromElsewhere(request)) return fail('Not allowed.', 403)
  if (!hasAi()) return fail('AI is not set up on this server.', 503)
  if (!rateLimit(`assistant:${getClientIP(request)}`, 40, 60 * 60_000) || !rateLimit('assistant:everyone', 2000, 24 * 60 * 60_000)) return fail('You have reached the limit for this hour. Try again later.', 429)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return fail('Add your resume, and a job offer of at least a few lines.', 400)

  const { data } = body
  const run = () => {
    switch (data.task) {
      case 'rewrite': return rewriteLines(data.lines, data.resume, data.style)
      case 'letter': return writeLetter(data.resume, data.job)
      case 'questions': return writeQuestions(data.resume, data.job)
      case 'feedback': return judgeAnswer(data.question, data.answer, data.resume)
    }
  }
  const result = await run()
  return result ? NextResponse.json({ result }) : fail('The AI did not give a usable answer. Try again in a moment.', 502)
}
