'use client'
import { useEffect, useMemo, useState } from 'react'
import { message } from '@/lib/api'
import { demand } from '@/lib/checks'
import { matchSkills, pair, requirements, type MeaningMatch } from '@/lib/job'
import { review, type Line } from '@/lib/resume'
import { newJob, titleOf, type Job } from '@/lib/store'
import Icon from './Icon'

const FIT = { shown: 'Shown by', partly: 'Maybe. Make it clearer', absent: 'No line shows this' }

interface MatchProps {
  main: Line[]
  jobs: Job[]
  job: Job | null
  onPick: (id: string) => void
  onJobs: (jobs: Job[], jobId: string | null) => void
  onVersion: () => void
}

export default function Match({ main, jobs, job, onPick, onJobs, onVersion }: MatchProps) {
  const lines = job?.lines ?? main
  const skills = useMemo(() => review(lines).skills, [lines])
  const match = useMemo(() => matchSkills(skills, job?.text ?? ''), [skills, job?.text])
  const market = useMemo(() => {
    const offers = jobs.map((j) => j.text).filter((t) => t.length > 60)
    return offers.length > 1 ? { offers: offers.length, rows: demand(offers, review(main).skills).slice(0, 12) } : null
  }, [jobs, main])
  const [meaning, setMeaning] = useState<{ job: string; items: MeaningMatch[] } | null>(null)
  const [others, setOthers] = useState<{ name: string; mine: boolean }[]>([])
  const offer = job?.text ?? ''
  useEffect(() => {
    let on = true
    const mine = lines.map((l) => l.text).join('\n').toLowerCase()
    const wait = setTimeout(async () => {
      const found = offer.length < 60 ? [] : (await import('@/lib/tagger')).otherSkills(offer)
      if (on) setOthers(found.map((name) => ({ name, mine: mine.includes(name.toLowerCase()) })))
    }, 300)
    return () => {
      on = false
      clearTimeout(wait)
    }
  }, [offer, lines])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const update = (change: Partial<Job>) => onJobs(jobs.map((j) => (j.id === job!.id ? { ...j, ...change } : j)), job!.id)
  const add = () => {
    const created = newJob()
    onJobs([created, ...jobs], created.id)
  }
  const remove = () => {
    if (!confirm(`Remove "${job!.title}", with its letter and its version of the resume?`)) return
    const rest = jobs.filter((j) => j.id !== job!.id)
    onJobs(rest, rest[0]?.id ?? null)
  }

  const compare = async () => {
    setBusy('Comparing…')
    setError('')
    try {
      const needs = requirements(job!.text)
      const proof = lines.filter((l) => l.kind === 'bullet' || (l.kind === 'text' && l.section !== 'top' && l.text.split(' ').length > 3))
      let items: MeaningMatch[] = []
      if (needs.length && proof.length) {
        const { embed } = await import('@/lib/meaning')
        const vectors = await embed([...needs, ...proof.map((l) => l.text)], (p) => setBusy(`Loading the model, ${p}%`)).catch(() => {
          throw new Error('The model could not be loaded. Check your connection and try again.')
        })
        items = pair(needs, vectors.slice(0, needs.length), proof, vectors.slice(needs.length))
      }
      setMeaning({ job: job!.id, items })
    } catch (e) {
      setError(message(e))
    }
    setBusy('')
  }

  return (
    <div className="two">
      <aside className="panel stack">
        <button className="btn btn-green" onClick={add}><Icon name="plus" /> Add an offer</button>
        <ul className="joblist">
          {jobs.map((j) => {
            const m = matchSkills(review(j.lines ?? main).skills, j.text)
            return (
              <li key={j.id}>
                <button className="job" aria-pressed={j.id === job?.id} onClick={() => onPick(j.id)}>
                  <strong>{j.title}</strong>
                  <span className="soft">{m.wanted.length ? `${m.matched.length} of ${m.wanted.length} skills` : 'No skills named'}{j.lines ? ', own version' : ''}{j.letter ? ', letter ready' : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {market && market.rows.length > 0 && (
          <div className="market">
            <h3>What your {market.offers} offers ask for</h3>
            <ul>
              {market.rows.map((d) => (
                <li key={d.skill} data-have={d.have}>
                  <span>{d.skill}{!d.have && <small>{d.near ? `Close to ${d.near}` : 'Not in your resume'}</small>}</span>
                  <span>{d.offers}</span>
                  <i style={{ width: `${(d.offers / market.offers) * 100}%` }} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {!jobs.length && <p className="soft">One resume in, a version for each job out. Your main resume never changes.</p>}
      </aside>

      {job ? (
        <section className="panel stack" aria-label="The offer">
          <div className="row">
            <input className="input" style={{ flex: 1, fontWeight: 700 }} value={job.title} maxLength={80} aria-label="Name of the job" onChange={(e) => update({ title: e.target.value })} />
            <button className="btn" onClick={remove}><Icon name="trash" size={18} /> Remove</button>
          </div>
          <label className="stack" style={{ gap: 6 }}>
            <strong>The offer</strong>
            <textarea className="input" rows={job.text ? 7 : 12} value={job.text} placeholder="Paste the full text of the offer" onChange={(e) => (setMeaning(null), update({ text: e.target.value.slice(0, 20_000), questions: null, ...(job.title === 'New job' || !job.title ? { title: titleOf(e.target.value) } : {}) }))} />
          </label>
          {match.wanted.length > 0 && (
            <>
              <p className="big-number">{match.matched.length}<small>of {match.wanted.length} skills</small></p>
              <ul className="chips">{match.matched.map((s) => <li key={s}>{s}</li>)}</ul>
              {match.near.length > 0 && <><p>Close to something you have. Name it if you have used it too:</p><ul className="chips" data-kind="missing">{match.near.map((n) => <li key={n.skill}>{n.skill}, like {n.by}</li>)}</ul></>}
              {match.missing.length > 0 && <><p>Not in your resume. Add the ones you have really used:</p><ul className="chips" data-kind="missing">{match.missing.map((s) => <li key={s}>{s}</li>)}</ul></>}
            </>
          )}
          {others.length > 0 && <><p>It may also ask for:</p><ul className="chips" data-kind="missing">{others.map((o) => <li key={o.name}>{o.name}{o.mine && ', in your resume'}</li>)}</ul></>}
          {job.text.trim().length >= 60 && (
            <div className="row">
              {!job.lines && <button className="btn btn-green" onClick={onVersion}>Make a version for this job</button>}
              <button className="btn" disabled={!!busy} onClick={compare}>{busy || 'Find my proof for each line'}</button>
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          {meaning?.job === job.id && (
            <div>
              <h3>What they ask for, and your best proof</h3>
              <p className="soft" style={{ margin: '6px 0 12px' }}>An estimate by a small AI that runs on your device. It works best in English.</p>
              <ul className="fits">
                {meaning.items.map((m) => (
                  <li key={m.requirement} data-fit={m.fit}><strong>{m.requirement}</strong><p>{FIT[m.fit]}{m.fit !== 'absent' && `: "${m.proof}"`}</p></li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <section className="panel stack"><h2>Add the job you want</h2><p className="soft">Paste the offer. TalentLens compares it with your resume, writes the letter and prepares the interview.</p></section>
      )}
    </div>
  )
}
