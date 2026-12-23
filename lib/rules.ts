import { findSkills } from './skills'
import type { AnalysisResult, JobMatch } from './types'

/** One thing a good resume has: points, a sentence when present, and advice when missing. */
interface Check {
  points: number
  passed: boolean
  strength: string
  advice: string
}

export function matchJob(resumeSkills: string[], jobDescription: string): JobMatch {
  const wanted = findSkills(jobDescription)
  const matched = wanted.filter((s) => resumeSkills.includes(s))
  const missing = wanted.filter((s) => !resumeSkills.includes(s))
  if (wanted.length === 0) {
    return { score: 0, matched, missing, suggestions: ['No known skills were found in this job description. Paste the full text of the offer.'] }
  }
  const suggestions = missing.slice(0, 3).map((s) => `If you have used ${s}, add where and what for. If not, it is worth learning for this job.`)
  if (matched.length) suggestions.push(`Put ${matched.slice(0, 3).join(', ')} near the top of your resume: the offer asks for them.`)
  return { score: Math.round((matched.length / wanted.length) * 100), matched, missing, suggestions }
}

/** Scores a resume with fixed, explainable checks. Used without an API key, or if the AI call fails. */
export function analyzeWithRules(resume: string, jobDescription?: string | null): AnalysisResult {
  const words = resume.split(/\s+/).filter(Boolean).length
  const skills = findSkills(resume)
  const numbers = resume.match(/\d+(?:[.,]\d+)?\s?%|\b\d+\s?(?:x|k|users|clients|projects|customers|utilisateurs|projets)\b/gi)?.length ?? 0
  const has = (re: RegExp) => re.test(resume)

  const checks: Check[] = [
    { points: 15, passed: has(/[\w.+-]+@[\w-]+\.\w+/) && has(/(?:\+|00)?\d[\d\s().-]{7,}\d/), strength: 'Contact details are easy to find.', advice: 'Add both an email address and a phone number at the top.' },
    { points: 15, passed: has(/\b(experience|expérience|employment|internship|stage)\b/i), strength: 'Has a clear experience section.', advice: 'Add an experience section with your role, the company and dates.' },
    { points: 10, passed: has(/\b(education|formation|degree|bachelor|master|diploma|diplôme|university|université)\b/i), strength: 'Education is listed.', advice: 'Add your education, with the school and dates.' },
    { points: 20, passed: skills.length >= 6, strength: `Names ${skills.length} concrete skills.`, advice: `Only ${skills.length} known skills were found. List the tools and languages you really use.` },
    { points: 20, passed: numbers >= 3, strength: 'Backs up results with numbers.', advice: 'Add results with numbers, such as time saved, users or accuracy.' },
    { points: 10, passed: has(/(linkedin\.com|github\.com|gitlab\.com|https?:\/\/|www\.)/i), strength: 'Links to a profile or portfolio.', advice: 'Add a link to your GitHub, LinkedIn or portfolio.' },
    { points: 10, passed: words >= 200 && words <= 900, strength: 'Good length: quick to read.', advice: words < 200 ? `At ${words} words it is very short. Describe what you did in each role.` : `At ${words} words it is long. Aim for under 900.` },
  ]

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0)
  const improvements = checks.filter((c) => !c.passed).map((c) => c.advice)

  return {
    score,
    summary: `The resume passes ${checks.filter((c) => c.passed).length} of ${checks.length} checks and mentions ${skills.length} recognised skills in ${words} words.`,
    skills,
    strengths: checks.filter((c) => c.passed).map((c) => c.strength),
    improvements: improvements.length ? improvements : ['All the basics are there. Adapt the wording to each job you apply for.'],
    ...(jobDescription?.trim() ? { jobMatch: matchJob(skills, jobDescription) } : {}),
    source: 'rules',
  }
}
