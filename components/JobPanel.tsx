'use client'
import { useMemo, useState } from 'react'
import type { InterviewQuestion } from '@/lib/assistant'
import { matchSkills, pair, requirements, type MeaningMatch } from '@/lib/job'
import { toText, type Line } from '@/lib/resume'
import { assistant } from './Desk'

const FIT = { shown: 'Your resume shows this', partly: 'Maybe. Make it clearer', absent: 'Not shown' }

interface JobPanelProps {
  lines: Line[]
  skills: string[]
  job: string
  ai: boolean
  onJob: (job: string) => void
}

export default function JobPanel({ lines, skills, job, ai, onJob }: JobPanelProps) {
  const match = useMemo(() => matchSkills(skills, job), [skills, job])
  const [meaning, setMeaning] = useState<MeaningMatch[] | null>(null)
  const [letter, setLetter] = useState('')
  const [questions, setQuestions] = useState<InterviewQuestion[] | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const ready = job.trim().length >= 60

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label)
    setError('')
    try {
      await work()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
    }
    setBusy('')
  }

  const compare = () =>
    run('Comparing…', async () => {
      const needs = requirements(job)
      const proof = lines.filter((l) => l.kind === 'bullet' || (l.kind === 'text' && l.section !== 'top' && l.text.split(' ').length > 3))
      if (!needs.length || !proof.length) return setMeaning([])
      let vectors: number[][]
      try {
        const { embed } = await import('@/lib/meaning')
        vectors = await embed([...needs, ...proof.map((l) => l.text)], (p) => setBusy(`Loading the model, ${p}%`))
      } catch (e) {
        console.error(e)
        throw new Error('The model could not be loaded. Check your connection and try again.')
      }
      setMeaning(pair(needs, vectors.slice(0, needs.length), proof, vectors.slice(needs.length)))
    })

  const resume = toText(lines)
  return (
    <div className="panel stack" role="tabpanel">
      <label className="stack" style={{ gap: 6 }}>
        <strong>The job offer</strong>
        <textarea
          className="input"
          rows={6}
          value={job}
          placeholder="Paste the full text of the offer"
          onChange={(e) => {
            onJob(e.target.value)
            setMeaning(null)
            setLetter('')
            setQuestions(null)
          }}
        />
      </label>

      {match.wanted.length > 0 && (
        <>
          <h3>{match.matched.length} of the {match.wanted.length} skills it names are in your resume</h3>
          {match.matched.length > 0 && <ul className="chips">{match.matched.map((s) => <li key={s}>{s}</li>)}</ul>}
          {match.missing.length > 0 && (
            <>
              <p>Missing. Add the ones you have really used:</p>
              <ul className="chips" data-kind="missing">{match.missing.map((s) => <li key={s}>{s}</li>)}</ul>
            </>
          )}
        </>
      )}

      {ready && (
        <div className="row">
          <button className="btn" disabled={!!busy} onClick={compare}>Compare by meaning</button>
          {ai && <button className="btn" disabled={!!busy} onClick={() => run('Writing the letter…', async () => setLetter(await assistant({ task: 'letter', resume, job })))}>Write a letter</button>}
          {ai && <button className="btn" disabled={!!busy} onClick={() => run('Preparing questions…', async () => setQuestions(await assistant({ task: 'questions', resume, job })))}>Interview questions</button>}
        </div>
      )}
      {busy && <p role="status">{busy}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {meaning && (
        <div>
          <h3>What the offer asks for, and your best proof</h3>
          <p className="muted" style={{ marginBottom: 12 }}>An estimate from a small AI on your device. It works best in English.</p>
          <ul className="fits">
            {meaning.map((m) => (
              <li key={m.requirement} data-fit={m.fit}>
                <strong>{m.requirement}</strong>
                <p>{FIT[m.fit]}{m.fit !== 'absent' && `: "${m.proof}"`}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {letter && (
        <div className="stack">
          <h3>Your letter</h3>
          <textarea className="input" rows={14} value={letter} onChange={(e) => setLetter(e.target.value)} aria-label="Cover letter" />
          <div className="row"><button className="btn btn-small" onClick={() => navigator.clipboard.writeText(letter)}>Copy letter</button></div>
        </div>
      )}
      {questions && (
        <div>
          <h3>Questions to prepare</h3>
          <dl className="qa">{questions.map((q) => <div key={q.question}><dt>{q.question}</dt><dd>{q.tip}</dd></div>)}</dl>
        </div>
      )}
    </div>
  )
}
