'use client'
import { useMemo, useState } from 'react'
import { diffWords } from '@/lib/diff'
import { ADVICE, review, toText, type Line } from '@/lib/resume'
import JobPanel from './JobPanel'

interface DeskProps {
  lines: Line[]
  job: string
  ai: boolean
  onChange: (lines: Line[], job: string) => void
  onClose: () => void
}

export async function assistant<T>(body: object): Promise<T> {
  const res = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data.result
}

export default function Desk({ lines, job, ai, onChange, onClose }: DeskProps) {
  const result = useMemo(() => review(lines), [lines])
  const [editing, setEditing] = useState<number | null>(null)
  const [suggestions, setSuggestions] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'score' | 'job' | 'read'>('score')

  const weak = lines.filter((l) => result.issues.get(l.id)?.length)
  const save = (id: number, text: string) => onChange(lines.map((l) => (l.id === id ? { ...l, text } : l)), job)

  const rewrite = async (targets: Line[]) => {
    setBusy(true)
    setError('')
    try {
      const answers = await assistant<{ id: number; text: string }[]>({ task: 'rewrite', resume: toText(lines), lines: targets.slice(0, 8).map(({ id, text }) => ({ id, text })) })
      setSuggestions((s) => ({ ...s, ...Object.fromEntries(answers.map((a) => [a.id, a.text])) }))
      if (answers.length) setEditing(answers[0].id)
      else setError('The AI had no honest improvement to offer here.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.')
    }
    setBusy(false)
  }

  const download = async () => {
    const { buildReport } = await import('@/lib/report') // loaded on demand: jsPDF is large
    buildReport(lines, result).save('talentlens-report.pdf')
  }

  return (
    <div className="wrap">
      <header className="top">
        <button className="logo" onClick={onClose}>TalentLens</button>
        <button className="btn" onClick={() => navigator.clipboard.writeText(toText(lines))}>Copy text</button>
        <button className="btn" onClick={download}>Download report</button>
        <button className="btn btn-dark" onClick={onClose}>New resume</button>
      </header>
      <main className="desk">
        <section className="sheet" aria-label="Your resume">
          {lines.map((line) => {
            if (line.kind === 'heading') return <h2 key={line.id}>{line.text}</h2>
            if (line.kind === 'text') return <p key={line.id}>{line.text}</p>
            const issues = result.issues.get(line.id) ?? []
            const suggestion = suggestions[line.id]
            const pending = suggestion && suggestion !== line.text
            if (editing !== line.id)
              return (
                <button key={line.id} className="point" data-ok={!issues.length} onClick={() => setEditing(line.id)}>
                  {line.text}
                  {issues.length > 0 && <small>{pending ? 'A rewrite is ready. Click to see it.' : ADVICE[issues[0]]}</small>}
                </button>
              )
            return (
              <div key={line.id} className="editor">
                <textarea className="input" rows={3} autoFocus value={line.text} onChange={(e) => save(line.id, e.target.value.replace(/\n/g, ' '))} aria-label="Edit this line" />
                {issues.length ? <ul>{issues.map((i) => <li key={i}>{ADVICE[i]}</li>)}</ul> : <p className="ok">Clear. Nothing to fix here.</p>}
                {pending && (
                  <div className="suggest">
                    <p>{diffWords(line.text, suggestion).map((p, i) => (p.kind === 'same' ? <span key={i}>{p.text} </span> : p.kind === 'removed' ? <del key={i}>{p.text} </del> : <ins key={i}>{p.text} </ins>))}</p>
                    <p className="muted">{suggestion.includes('[number]') ? 'Replace [number] with the real figure, and check' : 'Check'} that every word is true.</p>
                    <button className="btn btn-small" style={{ marginTop: 8 }} onClick={() => save(line.id, suggestion)}>Use this</button>
                  </div>
                )}
                {error && <p className="error" role="alert">{error}</p>}
                <div className="row">
                  {ai && <button className="btn btn-small" disabled={busy} onClick={() => rewrite([line])}>{busy ? 'Writing…' : 'Suggest a rewrite'}</button>}
                  <button className="btn btn-small btn-dark" onClick={() => setEditing(null)}>Done</button>
                </div>
              </div>
            )
          })}
        </section>

        <aside className="side">
          <div className="tabs" role="tablist">
            {([['score', 'Score'], ['job', 'Job match'], ['read', 'Software view']] as const).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>

          {tab === 'score' && (
            <div className="panel acuity" role="tabpanel">
              <p className="total">{result.score}<small>out of 100</small></p>
              <ul>
                {result.parts.map((p) => (
                  <li key={p.id}>
                    <span className="word" style={{ filter: `blur(${((1 - p.points / p.max) * 4.5).toFixed(1)}px)` }} aria-hidden>{p.title}</span>
                    <span className="pts"><span className="sr">{p.title} </span>{p.points} / {p.max}</span>
                    <p>{p.detail}</p>
                  </li>
                ))}
              </ul>
              {result.gaps.length > 0 && <p className="gaps">Add {result.gaps.join(', ')}.</p>}
              {ai && weak.length > 0 && (
                <button className="btn btn-dark" disabled={busy} style={{ marginTop: 12 }} onClick={() => rewrite(weak)}>
                  {busy ? 'Writing…' : `Suggest rewrites for ${Math.min(weak.length, 8)} red ${weak.length === 1 ? 'line' : 'lines'}`}
                </button>
              )}
              {error && <p className="error" role="alert">{error}</p>}
            </div>
          )}
          {tab === 'job' && <JobPanel lines={lines} skills={result.skills} job={job} ai={ai} onJob={(j) => onChange(lines, j)} />}
          {tab === 'read' && (
            <div className="panel stack" role="tabpanel">
              <p>Recruiting software turns your PDF into plain text first. This is what it can find in yours.</p>
              <dl className="read">
                <dt>Name</dt><dd>{lines[0]?.text ?? 'Not found'}</dd>
                <dt>E-mail</dt><dd>{result.contact.email || <span className="error">Not found</span>}</dd>
                <dt>Phone</dt><dd>{result.contact.phone || <span className="error">Not found</span>}</dd>
                <dt>Links</dt><dd>{result.contact.links.join(', ') || <span className="error">Not found</span>}</dd>
                <dt>Headings</dt><dd>{lines.filter((l) => l.kind === 'heading').map((l) => l.text).join(', ') || <span className="error">None recognised</span>}</dd>
                <dt>Length</dt><dd>{result.words} words</dd>
              </dl>
              <h3>Skills it recognises</h3>
              <ul className="chips">{result.skills.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
        </aside>
      </main>
    </div>
  )
}
