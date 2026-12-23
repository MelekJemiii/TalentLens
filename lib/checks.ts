// Checks on the whole resume, and across all the saved offers.
import { matchSkills } from './job'
import type { Line } from './resume'
import { findSkills } from './skills'

/** Skills that are only named in a list. A recruiter believes them more when a line shows them in use. */
export function unproven(lines: Line[]): string[] {
  const listed = findSkills(lines.filter((l) => l.section === 'skills' && l.kind !== 'heading').map((l) => l.text).join('\n'))
  const shown = findSkills(lines.filter((l) => l.section === 'experience' || l.section === 'projects').map((l) => l.text).join('\n'))
  return shown.length ? listed.filter((s) => !shown.includes(s)) : []
}

const MONTHS = ['jan', 'feb|fév|fev', 'mar', 'apr|avr', 'may|mai', 'jun|juin', 'jul|juil', 'aug|aoû|aou', 'sep', 'oct', 'nov', 'dec|déc']
const MONTH = String.raw`(?:(\p{L}{3,9})\.?\s+|(\d{1,2})[/.])?`
const RANGE = new RegExp(String.raw`${MONTH}((?:19|20)\d{2})\s*(?:-|–|—|to|until|à|au)\s*(?:${MONTH}((?:19|20)\d{2})|(present|now|today|current|ongoing|aujourd'hui|aujourd’hui|présent|en cours))`, 'giu')

const monthOf = (word?: string, digits?: string) => {
  if (digits) return Number(digits) - 1
  const at = word ? MONTHS.findIndex((m) => new RegExp(`^(${m})`, 'i').test(word)) : -1
  return at < 0 ? null : at
}

export interface Period {
  /** In months since the year 0. */
  from: number
  to: number
  /** A year without its month can be off by almost a year. */
  exact: boolean
}
export function periods(text: string, now: Date): Period[] {
  return [...text.matchAll(RANGE)].map(([, m1, d1, y1, m2, d2, y2]) => {
    const start = monthOf(m1, d1)
    const end = y2 ? monthOf(m2, d2) : now.getMonth()
    return { from: Number(y1) * 12 + (start ?? 0), to: (y2 ? Number(y2) : now.getFullYear()) * 12 + (end ?? 11), exact: start !== null && end !== null }
  })
}

/** Someone who writes "Intern, 2023" was busy in 2023, although there is no range. */
const loneYears = (text: string): Period[] => [...text.matchAll(/\b(?:19|20)\d{2}\b/g)].map(([y]) => ({ from: Number(y) * 12, to: Number(y) * 12 + 11, exact: false }))

const show = (month: number) => new Date(Date.UTC(Math.floor(month / 12), month % 12)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

const when = (month: number, p: Period) => (p.exact ? show(month) : String(Math.floor(month / 12)))

/** What a recruiter would ask about the dates. Only what is certain: "2021" then "2022" is not called a gap. */
export function timeline(lines: Line[], now = new Date()): string[] {
  const all = lines.filter((l) => ['experience', 'education', 'projects'].includes(l.section)).flatMap((l) => {
    const found = periods(l.text, now)
    return found.length || l.kind === 'bullet' ? found : loneYears(l.text)
  })
  const notes = all.filter((p) => p.to < p.from).map((p) => `One period ends before it starts, around ${Math.floor(p.from / 12)}. Check the years.`)
  const sorted = all.filter((p) => p.to >= p.from).sort((a, b) => a.from - b.from)
  let last = sorted[0]
  for (const p of sorted) {
    // Without months, a year counts in full, so the real gap is at least this long.
    if (p.from - last.to > 6) notes.push(`Nothing between ${when(last.to, last)} and ${when(p.from, p)}. Say what you did, or be ready for the question.`)
    if (p.to > last.to) last = p
  }
  return [...new Set(notes)]
}

export interface Demand {
  skill: string
  /** How many of the offers ask for it. */
  offers: number
  have: boolean
  near?: string
}
/** What the saved offers ask for, all together. One offer is an opinion, five are a market. */
export function demand(offers: string[], skills: string[]): Demand[] {
  const found = new Map<string, Demand>()
  for (const text of offers) {
    const match = matchSkills(skills, text)
    for (const skill of match.wanted) {
      const row = found.get(skill) ?? { skill, offers: 0, have: match.matched.includes(skill), near: match.near.find((n) => n.skill === skill)?.by }
      row.offers++
      found.set(skill, row)
    }
  }
  return [...found.values()].sort((a, b) => b.offers - a.offers || Number(a.have) - Number(b.have))
}
