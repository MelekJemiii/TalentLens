'use client'
import { useState } from 'react'
import { assistant, message } from '@/lib/api'
import { plainLetter } from '@/lib/prepare'
import { GAP, toText, type Line } from '@/lib/resume'
import type { Job } from '@/lib/store'

export default function Letter({ lines, job, ai, onLetter, onAdd }: { lines: Line[]; job: Job | null; ai: boolean; onLetter: (letter: string) => void; onAdd: () => void }) {
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  if (!job || job.text.trim().length < 60) return <section className="panel stack"><h2>Which job is the letter for?</h2><p className="soft">Add an offer first. The letter answers what it asks for, with facts from your resume.</p><div><button className="btn btn-green" onClick={onAdd}>Add an offer</button></div></section>

  const write = async () => {
    setBusy(true)
    setError('')
    try {
      onLetter(await assistant<string>({ task: 'letter', resume: toText(lines), job: job.text }))
    } catch (e) {
      setError(message(e))
    }
    setBusy(false)
  }
  return (
    <div className="two">
      <aside className="panel stack">
        <h2 style={{ fontSize: '1.75rem' }}>{job.title}</h2>
        <p className="soft">Short, for this job, with your own facts. Read it once more and change what does not sound like you.</p>
        {ai && <button className="btn btn-green" disabled={busy} onClick={write}>{busy ? 'Writing…' : 'Write it with AI'}</button>}
        <button className="btn" disabled={busy} onClick={() => onLetter(plainLetter(lines, job.text, job.title))}>Start from my best lines</button>
        {GAP.test(job.letter) && <p className="error">There is still a gap in square brackets.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </aside>
      <section className="panel stack">
        <textarea className="input" rows={20} value={job.letter} placeholder="Your letter appears here. You can also write it yourself." onChange={(e) => onLetter(e.target.value)} aria-label="Cover letter" />
        <div className="row"><button className="btn btn-dark" disabled={!job.letter} onClick={() => navigator.clipboard.writeText(job.letter).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1800)))}>{copied ? 'Copied' : 'Copy the letter'}</button></div>
      </section>
    </div>
  )
}
