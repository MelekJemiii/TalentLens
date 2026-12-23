// Everything the person makes stays in this browser. There is no account and no copy on the server.
import type { InterviewQuestion } from './assistant'
import type { DesignId } from './designs'
import type { Line } from './resume'
import { parseResume } from './resume'
import { SAMPLE_JOB, SAMPLE_RESUME } from './sample'

export interface Job {
  id: string
  title: string
  text: string
  /** Its own version of the resume, once the person asks for one. */
  lines: Line[] | null
  letter: string
  questions: InterviewQuestion[] | null
}
export interface Work {
  lines: Line[]
  design: DesignId
  jobs: Job[]
  jobId: string | null
  /** One score a day, to see the progress. */
  history: { day: string; score: number }[]
}

const KEY = 'talentlens-2'
export const newJob = (text = ''): Job => ({ id: Math.random().toString(36).slice(2, 10), title: titleOf(text), text, lines: null, letter: '', questions: null })

/** "We are looking for a full-stack developer for our…" -> "Full-stack developer" */
export function titleOf(text: string): string {
  const found =
    /(?:looking for|hiring|seeking|recrute(?:r|ons)?|recherch(?:e|ons))\s+(?:an?|une?|our next)?\s*(.{3,60}?)(?=\s+(?:for|to|who|with|in|at|pour|qui|avec|à|en)\b|[.,;:(\n]|$)/i.exec(text)?.[1] ??
    text.split('\n').map((l) => l.trim()).find((l) => l.length > 2 && l.length < 60)
  return found ? found.charAt(0).toUpperCase() + found.slice(1) : 'New job'
}

export const start = (lines: Line[], jobs: Job[] = []): Work => ({ lines, design: 'plain', jobs, jobId: jobs[0]?.id ?? null, history: [] })
export const sampleWork = (): Work => start(parseResume(SAMPLE_RESUME), [{ ...newJob(SAMPLE_JOB), id: 'sample' }])

export function load(): Work | null {
  try {
    const work = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return Array.isArray(work?.lines) && Array.isArray(work.jobs) ? work : null
  } catch {
    return null // storage can be blocked or damaged: start again
  }
}
export function store(work: Work | null) {
  try {
    if (work) localStorage.setItem(KEY, JSON.stringify(work))
    else localStorage.removeItem(KEY)
  } catch {} // the app works without it, for this visit
}

/** Keeps the last score of each day. */
export function remember(history: Work['history'], score: number, day = new Date().toISOString().slice(0, 10)): Work['history'] {
  const last = history.at(-1)
  if (last?.day === day) return last.score === score ? history : [...history.slice(0, -1), { day, score }]
  return [...history, { day, score }].slice(-30)
}
