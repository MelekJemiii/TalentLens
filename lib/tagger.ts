import { findSkills, KNOWN_NAMES } from './skills'
import model from './tagger.json'

// Finds skills that are not in our list, from the way they are written and the words around them.
// Trained on job ads whose skills were marked by people (SkillSpan, CC BY 4.0). See scripts/train-tagger.py. It reads English.

const WEIGHTS = new Map(Object.entries(model.weights as unknown as Record<string, number[]>))
const STEPS = model.steps
const LABELS = [0, 1, 2] // outside, first word, next word

const shape = (word: string) => word.replace(/[A-Z]/g, 'A').replace(/[a-z]/g, 'a').replace(/\d/g, '9').replace(/(.)\1+/g, '$1').slice(0, 5)

function known(low: string[]): string[] {
  const marks = low.map(() => '')
  for (let i = 0; i < low.length; i++)
    for (let size = 4; size; size--)
      if (i + size <= low.length && KNOWN_NAMES.has(low.slice(i, i + size).join(' '))) {
        for (let j = i; j < i + size; j++) marks[j] ||= j > i ? 'I' : 'B'
        break
      }
  return marks
}

/** Must give the same as features() in scripts/train-tagger.py. */
function features(words: string[]): string[][] {
  const low = words.map((w) => w.toLowerCase())
  const marks = known(low)
  const at = (i: number) => low[i] ?? '<>'
  return words.map((w, i) => {
    const l = low[i]
    const f = [`w=${l}`, `s=${shape(w)}`, `3=${l.slice(-3)}`, `2=${l.slice(-2)}`, `p=${l.slice(0, 3)}`, `-2=${at(i - 2)}`, `-1=${at(i - 1)}`, `+1=${at(i + 1)}`, `+2=${at(i + 2)}`, `b=${at(i - 1)}|${l}`, `n=${l}|${at(i + 1)}`]
    if (i) f.push(`-s=${shape(words[i - 1])}`, `-3=${low[i - 1].slice(-3)}`)
    if (i + 1 < words.length) f.push(`+s=${shape(words[i + 1])}`, `+3=${low[i + 1].slice(-3)}`)
    if (w.length > 1 && /[+#.]/.test(w)) f.push('sign')
    if (marks[i]) f.push(`k=${marks[i]}`)
    if (marks[i - 1]) f.push(`-k=${marks[i - 1]}`)
    if (marks[i + 1]) f.push(`+k=${marks[i + 1]}`)
    return f
  })
}

const addUp = (logs: number[]) => {
  const top = Math.max(...logs)
  return top + Math.log(logs.reduce((s, x) => s + Math.exp(x - top), 0))
}

/** For each word, the chance that it belongs to a skill, and that it starts one. */
export function chances(words: string[]): { inside: number; first: boolean }[] {
  const own = features(words).map((list) => LABELS.map((y) => list.reduce((sum, f) => sum + (WEIGHTS.get(f)?.[y] ?? 0), 0)))
  const ahead = [own[0]]
  for (let i = 1; i < own.length; i++) ahead.push(LABELS.map((y) => own[i][y] + addUp(LABELS.map((p) => ahead[i - 1][p] + STEPS[p][y]))))
  const back = own.map(() => [0, 0, 0])
  for (let i = own.length - 2; i >= 0; i--) back[i] = LABELS.map((y) => addUp(LABELS.map((n) => STEPS[y][n] + own[i + 1][n] + back[i + 1][n])))
  const total = addUp(ahead[ahead.length - 1])
  return own.map((_, i) => {
    const p = LABELS.map((y) => Math.exp(ahead[i][y] + back[i][y] - total))
    return { inside: 1 - p[0], first: p[1] > p[2] }
  })
}

/** The skills in one sentence, as [first word, word after the last]. */
export function spans(words: string[], sure = 0.5): [number, number][] {
  const out: [number, number][] = []
  if (!words.length) return out
  chances(words).forEach(({ inside, first }, i) => {
    if (inside < sure) return
    const last = out[out.length - 1]
    if (last && last[1] === i && !first) last[1]++
    else out.push([i, i + 1])
  })
  return out
}

export const wordsOf = (line: string): string[] => line.match(/[\p{L}\p{N}][\p{L}\p{N}+#&'’._-]*[\p{L}\p{N}+#]|[\p{L}\p{N}]|\.(?=NET)NET|[^\s\p{L}\p{N}]/gu) ?? []

// Words that a skill never is, or that say nothing on their own.
const EMPTY = /\b(degrees?|bachelor\S*|master\S*|diploma|years?|orientation|gender|disability|veteran|status|office|manager|specialist|day|location|salary|bonus|benefits|insurance|resume|you|we|our)\b|^(experience|knowledge|skills?|tools?|technolog\w+|software|systems?|it|data|computers?|team|business|certifications?|fluent|written|spoken|science|engineering|field|industry|testing|test|security|cloud|architecture|principles|proven|demonstrated|english)$|[.!?:]\S/i

const isName = (words: string[]) => words.every((w) => /^\.?\p{Lu}|\p{Ll}\p{Lu}|\d/u.test(w))
const isKnown = (words: string[]) => KNOWN_NAMES.has(words.join(' ').toLowerCase())

/** "Keycloak, Vault and Docker": a name that stands in a list next to a skill we know is a skill too. */
function inLists(words: string[]): string[][] {
  const items: string[][] = [[]]
  for (const w of words)
    if (/^([,;/()]|and|or|et|ou)$/i.test(w)) items.push([])
    else if (w !== '.') items[items.length - 1].push(w)
  const full = items.filter((i) => i.length)
  // The first and the last item often hold other words: "Experience with Docker", "React is a plus".
  const ends = full.map((item) => [1, 2, 3].flatMap((n) => [item.slice(-n), item.slice(0, n)]).find(isKnown))
  return full.flatMap((item, i) => {
    if (ends[i] || ![ends[i - 1], ends[i + 1], ends[i + 2], ends[i - 2]].some(Boolean)) return []
    let from = item.length
    while (from > 0 && isName([item[from - 1]])) from--
    // The first word of a sentence has a capital anyway.
    const name = item.slice(from || (i ? 0 : 1))
    return name.length && name.length <= 3 ? [name] : []
  })
}

/** What the text names besides the skills in our list, most often named first. */
export function otherSkills(text: string, max = 6): string[] {
  const found = new Map<string, { name: string; times: number }>()
  const add = (parts: string[]) => {
    const name = parts.join(' ').replace(/ ([.,/)])/g, '$1').replace(/([(/]) /g, '$1').replace(/^[^\p{L}\p{N}.]+|[^\p{L}\p{N}+#]+$/gu, '')
    if (name.length < 3 || name.length > 40 || parts.length > 4 || EMPTY.test(name) || findSkills(name).length) return
    const row = found.get(name.toLowerCase()) ?? { name, times: 0 }
    row.times++
    found.set(name.toLowerCase(), row)
  }
  for (const line of text.slice(0, 20_000).split(/\n+|(?<=[.!?;])\s+(?=[\p{Lu}•-])/u)) {
    // The model learned from text without commas. They still separate one skill from the next.
    const all = wordsOf(line).slice(0, 250)
    const words: string[] = []
    const cuts = new Set<number>()
    for (const w of all) if (w === ',' || w === ';') cuts.add(words.length)
      else words.push(w)
    const chance = words.length ? chances(words).map((c) => c.inside) : []
    const parts = spans(words, 0.22).flatMap(([a, b]) => {
      const edges = [a, ...[...cuts].filter((c) => c > a && c < b), b]
      return edges.slice(1).map((end, i) => [edges[i], end])
    })
    for (const [a, b] of parts) {
      // A name with a capital inside a sentence is often a tool. Ordinary words must be much surer.
      const sure = chance.slice(a, b).reduce((sum, c) => sum + c, 0) / (b - a)
      if (sure >= (a > 0 && isName(words.slice(a, b)) ? 0.25 : 0.8)) add(words.slice(a, b))
    }
    inLists(all).forEach(add)
  }
  return [...found.values()].sort((x, y) => y.times - x.times).slice(0, max).map((r) => r.name)
}
