import { describe, expect, it } from 'vitest'
import { DESIGNS } from '../lib/designs'
import { buildResume } from '../lib/pdf'
import { bestLines, plainFeedback, plainLetter, plainQuestions, startWith } from '../lib/prepare'
import { GAP, parseResume, review, structure } from '../lib/resume'
import { SAMPLE_JOB, SAMPLE_RESUME } from '../lib/sample'
import { remember, titleOf } from '../lib/store'

const lines = parseResume(SAMPLE_RESUME)

describe('startWith', () => {
  it.each([
    ['Responsible for the performance of the website', 'Improved the performance of the website, [result]'],
    ['I worked on moving our servers to Docker', 'Improved moving our servers to Docker, [result]'],
    ['Helped 3 teams', 'Improved 3 teams'],
  ])('%s', (text, expected) => expect(startWith('Improved', text)).toBe(expected))
  it('leaves a gap that counts as an issue until it is filled in', () => {
    const fixed = lines.map((l) => (l.text.startsWith('Responsible') ? { ...l, text: startWith('Improved', l.text) } : l))
    const line = fixed.find((l) => GAP.test(l.text))!
    expect(review(fixed).issues.get(line.id)).toContain('gap')
  })
})

it('groups the lines for a layout', () => {
  const r = structure(lines)
  expect(r).toMatchObject({ name: 'Alex Sample', role: 'Full-stack developer', contact: ['alex.sample@example.com', '+33 6 00 00 00 00', 'Lyon'] })
  expect(r.sections.map((s) => s.title)).toEqual(['Experience', 'Education', 'Skills', 'Languages'])
})

describe.each(DESIGNS.map((d) => d.id))('the PDF in the %s design', (id) => {
  it('keeps every word as real text', () => {
    // jsPDF writes text between brackets, so the raw file shows what software can read.
    const raw = buildResume(lines, id).output()
    for (const word of ['Alex', '1,200', 'TypeScript', 'Example University', 'French']) expect(raw, word).toContain(word)
  })
  it('adds pages for a long resume', () => {
    const long = parseResume(`Ada\nada@example.com\nExperience\n${'- Built a tool that saves 3 hours a week for the whole team\n'.repeat(70)}`)
    expect(buildResume(long, id).getNumberOfPages()).toBeGreaterThan(1)
  })
  it('survives an empty resume', () => expect(buildResume([], id).getNumberOfPages()).toBe(1))
})

describe('without AI', () => {
  it('picks lines with a result, close to the offer', () => expect(bestLines(lines, SAMPLE_JOB)[0]).toContain('1,200 clients'))
  it('writes a letter from facts of the resume only', () => {
    const letter = plainLetter(lines, SAMPLE_JOB, 'Full-stack developer')
    expect(letter).toContain('Alex Sample')
    expect(letter).not.toContain('Kubernetes')
    expect(letter).toMatch(GAP)
  })
  it('asks about what is missing', () => {
    const questions = plainQuestions(lines, SAMPLE_JOB)
    expect(questions).toHaveLength(5)
    expect(questions.map((q) => q.question).join()).toMatch(/uses Kubernetes|uses AWS/)
  })
  it('gives one thing to improve', () => {
    expect(plainFeedback('We did it.').improve).toMatch(/Say more/)
    expect(plainFeedback(`${'we moved the servers step by step '.repeat(10)}`).improve).toContain('"I"')
    expect(plainFeedback(`I cut the load time by 45%. ${'I measured each page first. '.repeat(10)}`).keep).toContain('figure')
  })
})

it('names a job from its offer', () => {
  expect(titleOf(SAMPLE_JOB)).toBe('Full-stack developer')
  expect(titleOf('Data analyst\nOlive Market, Tunis\nYou answer questions.')).toBe('Data analyst')
  expect(titleOf('')).toBe('New job')
})

it('keeps one score a day', () => {
  const day1 = remember([], 60, '2026-12-22')
  expect(remember(remember(day1, 65, '2026-12-23'), 70, '2026-12-23')).toEqual([{ day: '2026-12-22', score: 60 }, { day: '2026-12-23', score: 70 }])
})
