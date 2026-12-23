'use client'
import { useMemo, useState } from 'react'
import { assistant, message } from '@/lib/api'
import { timeline, unproven } from '@/lib/checks'
import { diffWords } from '@/lib/diff'
import { matchSkills } from '@/lib/job'
import { startWith, VERBS } from '@/lib/prepare'
import { ADVICE, GAP, toText, type Line, type Review } from '@/lib/resume'
import type { Job } from '@/lib/store'
import Icon from './Icon'

interface WriteProps {
  lines: Line[]
  result: Review
  job: Job | null
  ai: boolean
  before?: number
  onLines: (lines: Line[]) => void
  onTab: (tab: 'design' | 'match' | 'letter') => void
}

const Text = ({ text }: { text: string }) => <>{text.split(/(\[[^\]]+\])/).map((t, i) => (GAP.test(t) ? <mark key={i} className="fill">{t.slice(1, -1)}</mark> : t))}</>

export function Ring({ score }: { score: number }) {
  return (
    <svg width="78" height="78" viewBox="0 0 116 116" role="img" aria-label={`Score: ${score} out of 100`}>
      <circle cx="58" cy="58" r="49" fill="none" stroke="var(--line)" strokeWidth="13" />
      <circle cx="58" cy="58" r="49" fill="none" stroke={score >= 60 ? 'var(--green)' : 'var(--orange)'} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(score / 100) * 307.9} 307.9`} transform="rotate(-90 58 58)" />
      <text x="58" y="71" textAnchor="middle" fill="var(--ink)">{score}</text>
    </svg>
  )
}

export default function Write({ lines, result, job, ai, before, onLines, onTab }: WriteProps) {
  const [editing, setEditing] = useState<number | null>(null)
  const [ideas, setIdeas] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const notes = useMemo(() => {
    const alone = unproven(lines)
    return [...(alone.length ? [`Only in your list: ${alone.slice(0, 6).join(', ')}. Show them at work in a line.`] : []), ...timeline(lines)]
  }, [lines])

  const weak = lines.filter((l) => result.issues.get(l.id)?.length)
  const match = job ? matchSkills(result.skills, job.text) : null
  const save = (id: number, text: string) => onLines(lines.map((l) => (l.id === id ? { ...l, text } : l)))
  const remove = (id: number) => (setEditing(null), onLines(lines.filter((l) => l.id !== id)))
  const addAfter = (line: Line) => {
    const id = Math.max(...lines.map((l) => l.id)) + 1
    const at = lines.indexOf(line) + 1
    const kind = line.kind === 'heading' ? (['experience', 'projects'].includes(line.section) ? 'bullet' : 'text') : line.kind
    onLines([...lines.slice(0, at), { id, kind, section: line.section, text: '' }, ...lines.slice(at)])
    setEditing(id)
  }
  const open = (line: Line) => {
    setError('')
    setEditing(line.id)
    document.getElementById(`line-${line.id}`)?.scrollIntoView({ block: 'center' })
  }

  const rewrite = async (targets: Line[], style: 'clear' | 'other' | 'shorter' = 'clear') => {
    setBusy(true)
    setError('')
    try {
      const answers = await assistant<{ id: number; text: string }[]>({ task: 'rewrite', style, resume: toText(lines), lines: targets.slice(0, 8).map(({ id, text }) => ({ id, text })) })
      setIdeas((s) => ({ ...s, ...Object.fromEntries(answers.map((a) => [a.id, a.text])) }))
      if (answers.length) setEditing(answers[0].id)
      else setError('The AI had no honest improvement to offer here.')
    } catch (e) {
      setError(message(e))
    }
    setBusy(false)
  }

  const look = (line: Line, i: number) => (i === 0 ? 'name' : line.kind === 'heading' ? 'heading' : line.section === 'top' ? 'top' : lines[i + 1]?.kind === 'bullet' && line.kind === 'text' ? 'role' : line.kind)

  return (
    <div className="columns">
      <aside className="panel stack" aria-label="Score">
        <div className="ring">
          <Ring score={result.score} />
          <p><strong>{result.score >= 80 ? 'Strong.' : result.score >= 60 ? 'Good start.' : 'Let’s fix it.'}</strong>{before !== undefined && before !== result.score && <><br />Was {before} before</>}</p>
        </div>
        <ul className="bars">
          {result.parts.map((p) => (
            <li key={p.id}>
              <div><strong>{p.title}</strong><span>{p.points}/{p.max}</span></div>
              <meter min={0} max={p.max} low={p.max * 0.7} high={p.max * 0.7} optimum={p.max} value={p.points} aria-label={p.title} />
              <small>{p.detail}</small>
            </li>
          ))}
        </ul>
        <div className="steps">
          <strong>Next steps</strong>
          {result.gaps.map((g) => <button key={g} data-done="false" onClick={() => open(lines[Math.min(lines.length - 1, 2)])}><Icon name="right" /> Add {g}</button>)}
          <button data-done={!weak.length} onClick={() => weak[0] && open(weak[0])}><Icon name={weak.length ? 'right' : 'check'} /> {weak.length ? `Fix ${weak.length} ${weak.length === 1 ? 'line' : 'lines'}` : 'Every line is clear'}</button>
          <button onClick={() => onTab('design')}><Icon name="right" /> Choose a design</button>
        </div>
        {notes.length > 0 && <div className="steps"><strong>A recruiter may ask</strong><ul className="notes">{notes.map((n) => <li key={n}>{n}</li>)}</ul></div>}
        {ai && weak.length > 0 && <button className="btn" disabled={busy} onClick={() => rewrite(weak)}>{busy ? 'Writing…' : `Rewrite ${Math.min(weak.length, 8)} with AI`}</button>}
        {error && editing === null && <p className="error" role="alert">{error}</p>}
      </aside>

      <section className="panel paper" aria-label="Your resume">
        {lines.map((line, i) => {
          const issues = result.issues.get(line.id) ?? []
          const idea = ideas[line.id] !== line.text ? ideas[line.id] : undefined
          if (editing !== line.id)
            return (
              <button key={line.id} id={`line-${line.id}`} className="line" data-look={look(line, i)} data-weak={issues.length > 0} title={issues.length ? ADVICE[issues[0]] : 'Edit this line'} onClick={() => open(line)}>
                <span>{line.text ? <Text text={line.text} /> : <span className="soft">Empty line</span>}</span>
              </button>
            )
          return (
            <div key={line.id} id={`line-${line.id}`} className="edit">
              <textarea className="input" rows={line.kind === 'bullet' ? 3 : 1} autoFocus value={line.text} onChange={(e) => save(line.id, e.target.value.replace(/\n/g, ' '))} aria-label="Edit this line" />
              {line.kind === 'bullet' && line.text && (issues.length ? <ul>{issues.map((x) => <li key={x}>{ADVICE[x]}</li>)}</ul> : <p className="ok">Clear. Nothing to fix here.</p>)}
              {idea && (
                <>
                  <p className="proposal">{diffWords(line.text, idea).map((p, k) => (p.kind === 'removed' ? null : <Text key={k} text={`${p.text} `} />))}</p>
                  <div className="row">
                    <button className="btn btn-dark" onClick={() => save(line.id, idea)}>Use this line</button>
                    <button className="btn btn-white" disabled={busy} onClick={() => rewrite([line], 'other')}>Another</button>
                    <button className="btn btn-white" disabled={busy} onClick={() => rewrite([line], 'shorter')}>Shorter</button>
                  </div>
                  <p className="soft">Check that every word is true.</p>
                </>
              )}
              {issues.includes('weak') && !idea && (
                <div className="row" role="group" aria-label="Start with a verb">
                  <span>Start with</span>
                  {VERBS.map((v) => <button key={v} className="btn btn-small btn-white" onClick={() => save(line.id, startWith(v, line.text))}>{v}</button>)}
                </div>
              )}
              {error && <p className="error" role="alert">{error}</p>}
              <div className="row">
                <button className="btn btn-green" onClick={() => setEditing(null)}>Done</button>
                {ai && line.kind === 'bullet' && !idea && line.text.length > 5 && <button className="btn btn-white" disabled={busy} onClick={() => rewrite([line])}>{busy ? 'Writing…' : 'Rewrite with AI'}</button>}
                <button className="btn btn-white" onClick={() => addAfter(line)}><Icon name="plus" size={18} /> Line below</button>
                {i > 0 && <button className="btn btn-white" onClick={() => remove(line.id)} aria-label="Delete this line"><Icon name="trash" size={18} /></button>}
              </div>
            </div>
          )
        })}
      </section>

      <aside className="panel night jobside" aria-label="The job">
        {job && match ? (
          <>
            <span className="soft">Compared with</span>
            <h3>{job.title}</h3>
            {match.wanted.length > 0 ? (
              <>
                <p><strong style={{ color: 'var(--mint)' }}>{match.matched.length} of the {match.wanted.length} skills</strong> are in this resume</p>
                <ul className="chips">{match.matched.map((s) => <li key={s}>{s}</li>)}</ul>
                {match.near.length > 0 && <><span>Close to what you have</span><ul className="chips" data-kind="missing">{match.near.map((n) => <li key={n.skill}>{n.skill}, like {n.by}</li>)}</ul></>}
                {match.missing.length > 0 && <><span>Not there yet. Add only what you have used.</span><ul className="chips" data-kind="missing">{match.missing.map((s) => <li key={s}>{s}</li>)}</ul></>}
              </>
            ) : <p>This offer names no tool that TalentLens knows. Compare it by meaning.</p>}
            <button className="btn btn-mint" onClick={() => onTab('letter')}>Write the letter</button>
            <button className="btn btn-deep" onClick={() => onTab('match')}>See the details</button>
          </>
        ) : (
          <>
            <h3>Which job is it for?</h3>
            <p className="soft">Paste an offer. You see which skills it asks for, and which of your lines prove them.</p>
            <button className="btn btn-mint" onClick={() => onTab('match')}>Add an offer</button>
          </>
        )}
      </aside>
    </div>
  )
}
