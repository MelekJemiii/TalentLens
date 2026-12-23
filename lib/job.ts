import type { Line } from './resume'
import { closeTo, findSkills } from './skills'

export interface SkillMatch {
  wanted: string[]
  matched: string[]
  /** Not in the resume, but close to something that is. */
  near: { skill: string; by: string }[]
  missing: string[]
}

export function matchSkills(resumeSkills: string[], job: string): SkillMatch {
  const wanted = findSkills(job)
  const absent = wanted.filter((s) => !resumeSkills.includes(s))
  const near = absent.flatMap((skill) => {
    const by = closeTo(skill, resumeSkills)
    return by ? [{ skill, by }] : []
  })
  return { wanted, matched: wanted.filter((s) => resumeSkills.includes(s)), near, missing: absent.filter((s) => !near.some((n) => n.skill === s)) }
}

/** The sentences of a job offer that describe the work or ask for something. */
export function requirements(job: string): string[] {
  return job
    .split(/\n+|(?<=[.!?;])\s+/)
    .map((s) => s.replace(/^\s*[•●▪*–-]\s*/, '').trim())
    .filter((s) => s.split(/\s+/).length >= 4 && s.length < 400)
    .slice(0, 14)
}

export type Fit = 'shown' | 'partly' | 'absent'
export interface MeaningMatch {
  requirement: string
  proof: string
  similarity: number
  fit: Fit
}

/**
 * Pairs each requirement with the resume line closest in meaning. Vectors must be normalised.
 * Limits measured on sample pairs: real matches scored 0.45 or more, unrelated ones up to 0.34.
 */
export function pair(needs: string[], needVectors: number[][], lines: Line[], lineVectors: number[][]): MeaningMatch[] {
  return needs.map((requirement, i) => {
    let best = 0
    let similarity = -1
    lineVectors.forEach((v, j) => {
      const s = v.reduce((sum, x, k) => sum + x * needVectors[i][k], 0)
      if (s > similarity) [similarity, best] = [s, j]
    })
    return { requirement, proof: lines[best]?.text ?? '', similarity, fit: similarity >= 0.45 ? 'shown' : similarity >= 0.36 ? 'partly' : 'absent' }
  })
}
