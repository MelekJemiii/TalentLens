import { describe, expect, it } from 'vitest'
import { parseAiReply } from '../lib/ai'
import { buildReport } from '../lib/report'
import { analyzeWithRules, matchJob } from '../lib/rules'
import { findSkills } from '../lib/skills'

const RESUME = `Jane Doe - jane@example.com - +33 6 12 34 56 78 - github.com/jane
Experience: Developer at Acme. Cut load time by 40%, served 200 users, 12 projects shipped.
Education: Master in Computer Science
Skills: Python, React, TypeScript, Docker, PostgreSQL, C++, Git`

describe('findSkills', () => {
  it('handles symbols and aliases', () => {
    expect(findSkills('C++, C#, .NET, node, postgres and k8s.')).toEqual(['C++', 'C#', 'Node.js', '.NET', 'PostgreSQL', 'Kubernetes'])
  })
  it('does not find skills inside other words', () => {
    expect(findSkills('Javascripting, go to the reactor, excellent')).toEqual([])
  })
  it('tells Java from JavaScript', () => {
    expect(findSkills('JavaScript')).toEqual(['JavaScript'])
  })
})

describe('analyzeWithRules', () => {
  it('rewards a complete resume and explains what is missing', () => {
    const result = analyzeWithRules(RESUME)
    expect(result.score).toBe(90) // everything but the length
    expect(result.improvements).toEqual([expect.stringContaining('very short')])
    expect(result.jobMatch).toBeUndefined()
  })
  it('compares with a job description', () => {
    expect(matchJob(['React', 'Docker'], 'We need React, Docker, AWS and Kubernetes')).toMatchObject({ score: 50, matched: ['React', 'Docker'], missing: ['Kubernetes', 'AWS'] })
  })
})

describe('parseAiReply', () => {
  const good = { score: 140, summary: 'Fine', skills: ['Python', 3], strengths: ['a'], improvements: ['b'] }
  it('reads JSON inside prose, clamps the score and drops bad items', () => {
    expect(parseAiReply(`Sure! ${JSON.stringify(good)} Hope it helps`, false)).toMatchObject({ score: 100, skills: ['Python'], source: 'ai' })
  })
  it.each(['', 'I cannot do that', JSON.stringify(good).slice(0, 60), '{"score": 50}'])('rejects an unusable reply: %s', (reply) => {
    expect(parseAiReply(reply, false)).toBeNull()
  })
  it('needs a job match when one was asked for', () => {
    expect(parseAiReply(JSON.stringify(good), true)).toBeNull()
  })
})

it('builds a report that grows with its content', () => {
  const result = analyzeWithRules(RESUME, 'React and AWS')
  expect(buildReport(result).getNumberOfPages()).toBe(1)
  expect(buildReport({ ...result, improvements: Array(80).fill('Do more') }).getNumberOfPages()).toBeGreaterThan(1)
})
