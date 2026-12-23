'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import Editor, { type Tab } from '@/components/Editor'
import Icon from '@/components/Icon'
import ResumeView from '@/components/ResumeView'
import { saveFile } from '@/lib/api'
import { DESIGNS } from '@/lib/designs'
import { parseResume } from '@/lib/resume'
import { clean, load, sampleWork, start, store, type Work } from '@/lib/store'

const SAMPLE = sampleWork()

export default function HomePage() {
  const [work, setWork] = useState<Work | null>(null)
  const [sample, setSample] = useState(SAMPLE)
  const [tab, setTab] = useState<Tab>('write')
  const [ai, setAi] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const editor = useRef<HTMLElement>(null)

  useEffect(() => {
    setWork(load())
    fetch('/api/read').then(async (r) => setAi((await r.json()).ai)).catch(() => {})
  }, [])

  const change = (next: Work | null) => (setWork(next), store(next))
  const upload = async (file?: File) => {
    if (!file || busy) return
    setError('')
    if (file.name.endsWith('.json')) {
      const saved = clean(await file.text().then(JSON.parse).catch(() => null))
      if (!saved) return setError('This is not a copy made by TalentLens.')
      if (work && !confirm('Replace what is here with this copy?')) return
      setTab('write')
      return change(saved)
    }
    setBusy(true)
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch('/api/read', { method: 'POST', body })
      const data = await res.json()
      if (res.ok) {
        change({ ...start(parseResume(data.text)), jobs: work?.jobs.map((j) => ({ ...j, lines: null })) ?? [], jobId: work?.jobId ?? null })
        setTab('write')
        scrollTo({ top: 0 })
      } else setError(data.error)
    } catch {
      setError('No connection. Check your network and try again.')
    }
    setBusy(false)
  }
  const pick = (label: string, className: string) => (
    <label className={`btn pick ${className}`}>
      <Icon name="up" /> {busy ? 'Reading…' : label}
      <input type="file" accept=".pdf,.docx,.json,application/pdf" disabled={busy} onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} aria-label={`${label}: a PDF or a Word file`} />
    </label>
  )
  const show = (next: Tab) => (setTab(next), editor.current?.scrollIntoView())

  if (work)
    return (
      <>
        <header className="dark">
          <div className="wrap top">
            <span className="logo">TalentLens</span>
            <span className="push" />
            {error && <span role="alert">{error}</span>}
            {pick('Another resume', 'btn-deep')}
            <button className="btn btn-deep" onClick={() => saveFile(new Blob([JSON.stringify(work)], { type: 'application/json' }), 'talentlens-copy.json')}><Icon name="save" size={18} /> Save a copy</button>
            <button className="btn btn-deep" onClick={() => confirm('Delete this resume, its versions and its letters from this device?') && (change(null), setTab('write'))}><Icon name="trash" size={18} /> Delete</button>
          </div>
        </header>
        <main style={{ padding: 14, maxWidth: 1600, margin: '0 auto' }}><Editor work={work} ai={ai} tab={tab} onTab={setTab} onChange={change} /></main>
      </>
    )

  return (
    <>
      <div className="dark">
        <header className="wrap top">
          <span className="logo">TalentLens</span>
          <nav aria-label="Site"><a href="#editor">Editor</a><a href="#designs">Designs</a><a href="#interview">Interview</a><a href="#private">Privacy</a><Link href="/how-it-works">How it works</Link></nav>
          <span className="push" />
          {pick('Start now', 'btn-mint')}
        </header>
        <section className="wrap hero">
          <h1>A resume that answers the job</h1>
          <div className="stack" style={{ gap: 24 }}>
            <p>Write, score, rewrite and match in one editor. When you finish, the PDF, the letter and the interview answers are ready too.</p>
            <div className="row">{pick('Open my resume', 'btn-mint btn-big')}<button className="btn btn-deep btn-big" onClick={() => (change(sample), scrollTo({ top: 0 }))}>Use the sample</button></div>
            {error && <p role="alert" style={{ color: 'var(--gap)', fontWeight: 600 }}>{error}</p>}
          </div>
        </section>
      </div>
      <main>
        <section id="editor" ref={editor} className="lift" aria-label="Try it with a sample"><Editor work={sample} ai={ai} tab={tab} onTab={setTab} onChange={setSample} /></section>
        <section className="sec wrap three">
          <div><h3>Type, and the score follows</h3><p>Every point has a reason you can read. There is no secret formula.</p></div>
          <div><h3>The AI can’t make up numbers</h3><p>When a figure would help, it leaves a gap in orange. You fill in the truth.</p></div>
          <div><h3>It reads like the robots do</h3><p>See what recruiting software will find in your file, and what it will miss.</p></div>
        </section>
        <section className="sec wrap">
          <div className="split"><h2>From a duty to a result</h2><p>The editor finds the lines that say little, and shows what is missing. You keep the facts.</p></div>
          <ul className="before-after">
            {[
              ['Responsible for the performance of the website', 'Improved the performance of the website, ', 'by how much?', 'Start with what you did'],
              ['I worked on moving our servers to Docker', 'Moved ', 'how many?', 'Drop the “I”', ' servers to Docker with the operations team'],
              ['Team player, motivated and passionate about clean code', '', 'one thing you did for clean code', 'Replace the cliché with proof'],
            ].map(([before, start, gap, why, end = '']) => (
              <li key={before}><span className="why">{why}</span><p className="was"><s>{before}</s></p><p className="is">{start}<mark className="fill">{gap}</mark>{end}</p></li>
            ))}
          </ul>
        </section>
        <section id="designs" className="pale">
          <div className="sec wrap">
            <div className="split"><h2>Four designs, one click apart</h2><p>All of them keep real text for the software. Your words stay the same.</p></div>
            <div className="gallery">
              {DESIGNS.map((d) => <button key={d.id} className="card-link" onClick={() => (setSample({ ...sample, design: d.id }), show('design'))}><ResumeView lines={SAMPLE.lines} design={d.id} /><strong>{d.title}</strong></button>)}
            </div>
          </div>
        </section>
        <section className="market-sec">
          <div className="sec wrap">
            <div><h2>Five offers tell you what to learn</h2><p>Save the offers you like. TalentLens counts what they ask for, in any trade, and shows what is not in your resume yet.</p><p><Link href="/how-it-works">See how well it reads them</Link></p></div>
            <div className="panel market">
              <h3>An example with five offers</h3>
              <ul>{[['React', 5, true, ''], ['TypeScript', 4, true, ''], ['Docker', 3, true, ''], ['Kubernetes', 3, false, 'Close to Docker'], ['AWS', 2, false, 'Not in your resume']].map(([skill, n, have, note]) => <li key={String(skill)} data-have={have}><span>{skill}{note && <small>{note}</small>}</span><span>{n}</span><i style={{ width: `${Number(n) * 20}%` }} /></li>)}</ul>
            </div>
          </div>
        </section>
        <section id="interview" className="minty">
          <div className="sec wrap">
            <div><h2>Rehearse the hard question</h2><p>The app reads the job and your resume, then asks what a recruiter would. Answer out loud or in writing, and hear what to keep and what to change.</p><button className="btn btn-dark btn-big" onClick={() => show('interview')}><Icon name="mic" /> Start a practice</button></div>
            <ul className="talk">
              <li>This job uses Kubernetes, and I don’t see it in your resume. How would you handle that?</li>
              <li className="me">I haven’t used it at work. I moved our servers to Docker, so I know the first half, and I’m learning the rest.</li>
              <li><strong>Honest and calm. Keep it.</strong> Add one thing you have already tried, even at home.</li>
            </ul>
          </div>
        </section>
        <section id="private" className="sec wrap three">
          <div><h3>It stays with you</h3><p>Your resume, versions and letters are kept in this browser. There is no account, and you can delete everything in one click. To move to another device, save a copy and open it there.</p></div>
          <div><h3>Read, then forgotten</h3><p>The server turns your file into text and keeps nothing.</p></div>
          <div><h3>You decide about the AI</h3><p>Text goes to an AI service only when you press a button that says AI, or ask how an answer was. The job comparison runs on your device.</p></div>
        </section>
      </main>
      <div className="dark close">
        <div className="wrap">
          <div className="split"><h2>Your next version is a minute away</h2>{pick('Open my resume', 'btn-mint btn-big')}</div>
          <footer><strong className="logo" style={{ color: '#fff', marginRight: 'auto' }}>TalentLens</strong><a href="#editor">Editor</a><a href="#designs">Designs</a><a href="#private">Privacy</a><Link href="/how-it-works">How it works</Link></footer>
        </div>
      </div>
    </>
  )
}
