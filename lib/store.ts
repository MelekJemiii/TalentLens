// Everything the person makes stays in this browser. There is no account and no copy on the server.
import type { InterviewQuestion } from './assistant'
import { designOf, type DesignId } from './designs'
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

const KINDS = ['heading', 'bullet', 'text']
const SECTIONS = ['top', 'summary', 'experience', 'projects', 'education', 'skills', 'languages', 'other']
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []) // eslint-disable-line @typescript-eslint/no-explicit-any
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const cleanLines = (v: unknown): Line[] =>
  list(v).slice(0, 600).filter((l) => KINDS.includes(l?.kind) && SECTIONS.includes(l.section) && typeof l.text === 'string').map((l, id) => ({ id, kind: l.kind, section: l.section, text: text(l.text, 2000) }))

/** Checks saved work before the app uses it. A backup file can come from anywhere. */
export function clean(work: unknown): Work | null {
  const w = work as Partial<Work> | null
  const lines = cleanLines(w?.lines)
  if (!w || !lines.length) return null
  const jobs = list(w.jobs).slice(0, 100).filter((j) => j && typeof j.id === 'string').map((j): Job => {
    const own = cleanLines(j.lines)
    const questions = list(j.questions).filter((q) => typeof q?.question === 'string').map((q) => ({ ...q, question: text(q.question, 500), tip: text(q.tip, 500) }))
    return { id: j.id.slice(0, 40), title: text(j.title, 80) || 'New job', text: text(j.text, 20_000), lines: own.length ? own : null, letter: text(j.letter, 20_000), questions: questions.length ? questions : null }
  })
  return {
    lines,
    design: designOf(w.design as DesignId).id,
    jobs,
    jobId: jobs.some((j) => j.id === w.jobId) ? w.jobId! : (jobs[0]?.id ?? null),
    history: list(w.history).filter((h) => /^\d{4}-\d\d-\d\d$/.test(h?.day) && Number.isFinite(h.score)).map(({ day, score }) => ({ day, score })).slice(-30),
  }
}

export function load(): Work | null {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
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
