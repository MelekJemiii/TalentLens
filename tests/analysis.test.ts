import { describe, expect, it } from 'vitest'
import { guard } from '../lib/assistant'
import { matchSkills, pair, requirements } from '../lib/job'
import { buildReport } from '../lib/report'
import { hasResult, parseResume, review } from '../lib/resume'
import { SAMPLE_JOB, SAMPLE_RESUME } from '../lib/sample'
import { findSkills } from '../lib/skills'

const issues = (text: string) => {
  const lines = parseResume(`Experience\n- ${text}`)
  return review(lines).issues.get(1)
}

describe('findSkills', () => {
  it('handles symbols and aliases', () => expect(findSkills('C++, C#, .NET, node, postgres and k8s.')).toEqual(['C++', 'C#', 'Node.js', '.NET', 'PostgreSQL', 'Kubernetes']))
  it('does not find skills inside other words', () => expect(findSkills('Javascripting, go to the reactor, excellent')).toEqual([]))
})

describe('parseResume', () => {
  it('joins a wrapped bullet point', () => {
    const lines = parseResume('Experience\n• Built a tool that\n  saves 3 hours a week\n• Led 2 people')
    expect(lines.map((l) => l.text)).toEqual(['Experience', 'Built a tool that saves 3 hours a week', 'Led 2 people'])
  })
  it('reads French headings', () => expect(parseResume('Expériences professionnelles\nFormation\nCompétences :').map((l) => l.section)).toEqual(['experience', 'education', 'skills']))
})

describe('checks', () => {
  it.each([
    ['Responsible for the website of 3 clients', ['weak']],
    ['Wrote the REST API and its documentation', ['number']],
    ['I built 3 websites for local shops', ['person']],
    ['Cut page load time by 45% with caching', []],
  ])('%s', (text, expected) => expect(issues(text)).toEqual(expected))
  it('does not take a year or a version for a result', () => {
    expect(hasResult('Moved to Python3 in 2024')).toBe(false)
    expect(hasResult('Trained 12 people in 2024')).toBe(true)
  })
  it('scores the sample, and a fix raises the score', () => {
    const lines = parseResume(SAMPLE_RESUME)
    const before = review(lines).score
    const fixed = lines.map((l) => (l.text.startsWith('Responsible') ? { ...l, text: 'Raised the speed score of the website from 52 to 91' } : l))
    expect(before).toBeGreaterThan(40)
    expect(before).toBeLessThan(85)
    expect(review(fixed).score).toBeGreaterThan(before)
  })
  it('survives an empty resume', () => expect(review([]).score).toBe(0))
})

describe('guard: the AI cannot invent', () => {
  it('turns an invented number into a gap', () => expect(guard('Cut costs by 35% for 12 clients', 'Cut costs for 12 clients')).toBe('Cut costs by [number]% for 12 clients'))
  it('refuses a tool that is not in the resume', () => expect(guard('Built it with Kubernetes', 'Built it with Docker')).toBeNull())
})

describe('job match', () => {
  it('compares skills', () => expect(matchSkills(['React', 'Docker'], SAMPLE_JOB)).toMatchObject({ matched: ['React', 'Docker'], near: [{ skill: 'Kubernetes', by: 'Docker' }], missing: expect.arrayContaining(['AWS']) }))
  it('splits the offer into requirements', () => expect(requirements(SAMPLE_JOB)).toContain('You improve the speed of our pages.'))
  it('pairs by closest vector', () => {
    const lines = parseResume('Experience\n- Baked bread every day\n- Wrote fast code')
    expect(pair(['code'], [[0, 1]], lines.slice(1), [[1, 0], [0.1, 0.99]])[0]).toMatchObject({ proof: 'Wrote fast code', fit: 'shown' })
  })
})

it('builds a report that grows with its content', () => {
  const lines = parseResume(SAMPLE_RESUME)
  expect(buildReport(lines, review(lines)).getNumberOfPages()).toBe(1)
  const long = parseResume(`Experience\n${'- Worked on many things for the company\n'.repeat(60)}`)
  expect(buildReport(long, review(long)).getNumberOfPages()).toBeGreaterThan(1)
})
