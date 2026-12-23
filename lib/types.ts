export interface JobMatch {
  score: number
  matched: string[]
  missing: string[]
  suggestions: string[]
}

export interface AnalysisResult {
  score: number
  summary: string
  skills: string[]
  strengths: string[]
  improvements: string[]
  jobMatch?: JobMatch
  /** `ai` when a model wrote it, `rules` when the built-in analyser did. */
  source: 'ai' | 'rules'
}
