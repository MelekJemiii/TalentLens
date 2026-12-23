import { findSkills } from './skills'

export type SectionId = 'top' | 'summary' | 'experience' | 'projects' | 'education' | 'skills' | 'languages' | 'other'
export type LineKind = 'heading' | 'bullet' | 'text'

export interface Line {
  id: number
  kind: LineKind
  section: SectionId
  text: string
}

const HEADINGS: [SectionId, RegExp][] = [
  ['summary', /^(professional )?(summary|profile|about( me)?|objective)$|^(profil|résumé|à propos|objectif)( professionnel)?$/i],
  ['experience', /^(work |professional |employment )?(experience|history|employment)$|^exp[ée]riences?( professionnelles?)?$|^stages?$|^internships?$/i],
  ['projects', /^(personal |selected |key |main )?projects?$|^projets?( personnels| acad[ée]miques)?$/i],
  ['education', /^education( and (awards|training))?$|^(formations?|[ée]tudes|dipl[ôo]mes)( acad[ée]miques?)?$/i],
  ['skills', /^(technical |key |core )?skills$|^comp[ée]tences( techniques)?$/i],
  ['languages', /^languages$|^langues$/i],
  ['other', /^(awards?|certifications?|certificates?|interests|hobbies|volunteering|publications|references|distinctions?|centres d.int[ée]r[êe]t|loisirs)$/i],
]
const BULLET = /^\s*[•●▪◦‣∙·*–—-]\s+/

const headingOf = (line: string) => HEADINGS.find(([, re]) => re.test(line.replace(/[:\s]+$/, '').trim()))?.[0]

/** Turns the raw text of a PDF into headings, bullet points and other lines, and joins wrapped lines. */
export function parseResume(raw: string): Line[] {
  const lines: Line[] = []
  let section: SectionId = 'top'
  for (const original of raw.split('\n')) {
    const text = original.replace(/\s+/g, ' ').trim()
    if (!text || /^(page )?\d+( ?\/ ?\d+)?$/i.test(text)) continue
    const heading = headingOf(text)
    if (heading) {
      section = heading
      lines.push({ id: lines.length, kind: 'heading', section, text })
      continue
    }
    const last = lines.at(-1)
    const bullet = BULLET.test(original)
    // A line that starts in lower case carries on from a bullet point that has not ended yet.
    if (!bullet && last?.kind === 'bullet' && !/[.!?]$/.test(last.text) && (/^[\p{Ll}\d(]/u.test(text) || last.text.length > 75)) {
      last.text += ` ${text}`
      continue
    }
    const sentence = (section === 'experience' || section === 'projects') && text.split(' ').length >= 9
    lines.push({ id: lines.length, kind: bullet || sentence ? 'bullet' : 'text', section, text: text.replace(BULLET, '') })
  }
  return lines
}

export type IssueId = 'gap' | 'weak' | 'number' | 'long' | 'short' | 'person' | 'buzz' | 'repeat'
export const ADVICE: Record<IssueId, string> = {
  gap: 'Fill in the gap, or remove it.',
  weak: 'Start with what you did: built, led, cut, wrote.',
  number: 'Add a result: how many, how much, how fast?',
  long: 'Split it or cut it to under 30 words.',
  short: 'Say what you did, how, and what changed.',
  person: 'Drop "I" and "my". They are understood.',
  buzz: 'Replace the cliché with proof.',
  repeat: 'You already start a line with this verb. Try another.',
}

export const WEAK = /^(?:i |j'ai |je )?(responsible for|worked (on|with)|work(ing)? on|helped|help(ing)?|assisted|participated|involved in|in charge of|tasked with|duties|handled|did|made|responsable d|particip(ation|é|er)|aide |aidé|chargée? d|en charge d|travail(lé)? sur)/i
/** A place that the person still has to fill in, such as [number]. */
export const GAP = /\[[^\]]+\]/
const PERSON = /(?<!\p{L})(I|I'm|I've|my|me|we|our|je|j'ai|mon|ma|mes|nous|notre)(?!\p{L})/u
const BUZZ = /\b(team player|hard.?working|passionate|motivated|detail.oriented|go.getter|think outside|results?.driven|dynamic|self.starter|proven track record|synerg\w+|guru|ninja|passionnée?|motivée?|dynamique|rigoureux|rigoureuse|esprit d.équipe|force de proposition)\b/i
// A year alone is a date, not a result.
export const hasResult = (text: string) => /\d/.test(text.replace(/\b(19|20)\d{2}\b/g, '').replace(/\b[A-Za-z]+[-.]?\d+\b/g, ''))

export function issuesOf(line: Line, all: Line[]): IssueId[] {
  if (line.kind !== 'bullet') return []
  const words = line.text.split(/\s+/)
  const issues: IssueId[] = []
  if (GAP.test(line.text)) issues.push('gap')
  if (WEAK.test(line.text)) issues.push('weak')
  if (!hasResult(line.text)) issues.push('number')
  if (words.length > 32) issues.push('long')
  if (words.length < 5) issues.push('short')
  if (PERSON.test(line.text)) issues.push('person')
  if (BUZZ.test(line.text)) issues.push('buzz')
  const verb = words[0].toLowerCase()
  if (!issues.includes('weak') && all.slice(0, all.indexOf(line)).some((l) => l.kind === 'bullet' && l.text.split(/\s+/)[0].toLowerCase() === verb)) issues.push('repeat')
  return issues
}

export interface Part {
  id: 'basics' | 'impact' | 'wording' | 'skills'
  title: string
  points: number
  max: number
  detail: string
}

export interface Contact {
  email?: string
  phone?: string
  links: string[]
}

export const contactOf = (text: string): Contact => ({
  email: /[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,5}/.exec(text)?.[0],
  phone: /(?:\+|\b00)?\d[\d\s().-]{7,22}\d/.exec(text)?.[0].trim(),
  links: [...new Set(text.match(/(?:https?:\/\/|www\.)[^\s|,·]+|\b(?:linkedin|github|gitlab)\.com\/[^\s|,·]+/gi) ?? [])].slice(0, 4),
})

export interface Review {
  score: number
  parts: Part[]
  issues: Map<number, IssueId[]>
  skills: string[]
  contact: Contact
  /** What is missing from the resume as a whole. */
  gaps: string[]
  words: number
}

/** Fixed, explained checks. They run in the browser, so the score follows every edit. */
export function review(lines: Line[]): Review {
  const text = lines.map((l) => l.text).join('\n')
  const words = text.split(/\s+/).filter(Boolean).length
  const contact = contactOf(text)
  const skills = findSkills(text)
  const bullets = lines.filter((l) => l.kind === 'bullet')
  const issues = new Map(bullets.map((l) => [l.id, issuesOf(l, lines)]))
  const has = (section: SectionId) => lines.some((l) => l.kind === 'heading' && l.section === section)

  const basics: [boolean, number, string][] = [
    [!!contact.email, 6, 'an e-mail address'],
    [!!contact.phone, 4, 'a phone number'],
    [contact.links.length > 0, 4, 'a link to your work or profile'],
    [has('experience') || has('projects'), 6, 'an "Experience" heading'],
    [has('education'), 4, 'an "Education" heading'],
    [has('skills'), 3, 'a "Skills" heading'],
    [words >= 180 && words <= 950, 3, words < 180 ? `more detail (only ${words} words)` : `fewer words (${words} is long)`],
  ]
  const share = (ok: (ids: IssueId[]) => boolean) => (bullets.length ? bullets.filter((b) => ok(issues.get(b.id)!)).length / bullets.length : 0)
  const withResult = bullets.filter((b) => !issues.get(b.id)!.includes('number')).length
  const clean = bullets.filter((b) => issues.get(b.id)!.every((i) => i === 'number')).length

  const parts: Part[] = [
    { id: 'basics', title: 'Basics', max: 30, points: basics.reduce((n, [ok, p]) => n + (ok ? p : 0), 0), detail: 'Contact details, headings and length' },
    // Not every line needs a figure: six in ten is enough for full marks.
    { id: 'impact', title: 'Results', max: 25, points: Math.round(25 * Math.min(1, share((i) => !i.includes('number')) / 0.6)), detail: bullets.length ? `${withResult} of ${bullets.length} points show a number` : 'No bullet points found' },
    { id: 'wording', title: 'Wording', max: 25, points: Math.round(25 * share((i) => i.every((x) => x === 'number'))), detail: bullets.length ? `${clean} of ${bullets.length} points are clear and direct` : 'No bullet points found' },
    { id: 'skills', title: 'Skills', max: 20, points: Math.min(20, skills.length * 2), detail: `${skills.length} skills recognised` },
  ]
  return { score: parts.reduce((n, p) => n + p.points, 0), parts, issues, skills, contact, gaps: basics.filter(([ok]) => !ok).map(([, , what]) => what), words }
}

export const toText = (lines: Line[]) => lines.map((l) => (l.kind === 'bullet' ? `- ${l.text}` : l.kind === 'heading' ? `\n${l.text}` : l.text)).join('\n').trim()

export interface Section {
  id: SectionId
  title: string
  lines: Line[]
}
export interface Resume {
  name: string
  role: string
  contact: string[]
  sections: Section[]
}

/** The same lines, grouped for a layout: who, how to reach them, then the sections. */
export function structure(lines: Line[]): Resume {
  const first = lines.findIndex((l) => l.kind === 'heading')
  const top = (first < 0 ? lines : lines.slice(0, first)).map((l) => l.text)
  const isContact = (t: string) => /@|\+?\d[\d\s().-]{7,}|https?:|www\.|\.com\//.test(t)
  const sections: Section[] = []
  for (const line of first < 0 ? [] : lines.slice(first)) {
    if (line.kind === 'heading') sections.push({ id: line.section, title: line.text, lines: [] })
    else sections.at(-1)!.lines.push(line)
  }
  const [name = '', ...rest] = top
  return {
    name,
    role: rest.filter((t) => !isContact(t)).join(' '),
    contact: rest.filter(isContact).flatMap((t) => t.split(/\s*[|·•]\s*/)).filter(Boolean),
    sections,
  }
}
