'use client'
import { useEffect, useState } from 'react'
import Desk from '@/components/Desk'
import { parseResume, type Line } from '@/lib/resume'
import { SAMPLE_JOB, SAMPLE_RESUME } from '@/lib/sample'

const KEY = 'talentlens'
interface Saved {
  lines: Line[]
  job: string
}

export default function HomePage() {
  const [work, setWork] = useState<Saved | null>(null)
  const [ai, setAi] = useState(false)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser has it
      if (saved) setWork(JSON.parse(saved))
    } catch {} // storage can be blocked: the app works without it
    fetch('/api/read').then(async (r) => setAi((await r.json()).ai)).catch(() => {})
  }, [])

  const change = (next: Saved | null) => {
    setWork(next)
    try {
      if (next) sessionStorage.setItem(KEY, JSON.stringify(next))
      else sessionStorage.removeItem(KEY)
    } catch {}
  }

  const upload = async (file?: File) => {
    if (!file || busy) return
    setBusy(true)
    setError('')
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch('/api/read', { method: 'POST', body })
      const data = await res.json()
      if (res.ok) change({ lines: parseResume(data.text), job: '' })
      else setError(data.error)
    } catch {
      setError('No connection. Check your network and try again.')
    }
    setBusy(false)
  }

  if (work) return <Desk lines={work.lines} job={work.job} ai={ai} onChange={(lines, job) => change({ lines, job })} onClose={() => change(null)} />

  return (
    <div className="wrap">
      <header className="top"><span className="logo">TalentLens</span></header>
      <main>
        <section className="chart">
          <h1 aria-label="Is your CV clear enough to hire you?">
            <span aria-hidden>CV</span>
            <span aria-hidden>CLEAR</span>
            <span aria-hidden>ENOUGH</span>
            <span aria-hidden>TO HIRE YOU?</span>
          </h1>
        </section>
        <div className="duo">
          <label data-over={over} onDragOver={(e) => (e.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)} onDrop={(e) => (e.preventDefault(), setOver(false), upload(e.dataTransfer.files[0]))}>
            <input type="file" accept="application/pdf" disabled={busy} onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ''))} aria-label="Your resume, as a PDF" />
            <strong>{busy ? 'Reading…' : 'Check my resume'}</strong>
            <span>Drop a PDF here, or choose one</span>
          </label>
          <button onClick={() => change({ lines: parseResume(SAMPLE_RESUME), job: SAMPLE_JOB })}>
            <strong>Try a sample</strong>
            <span>With a job offer to compare</span>
          </button>
        </div>
        {error && <p className="error" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        <section className="promise">
          <div>
            <h2>Every point is explained</h2>
            <p>No mystery score. Click a red line to see what weakens it, fix it on the page and watch the score follow.</p>
          </div>
          <div>
            <h2>The AI cannot make up numbers</h2>
            <p>If a number is not in your resume, it becomes a gap for you to fill in. A tool you never mentioned is refused. You still check the words.</p>
          </div>
          <div>
            <h2>Your resume is not stored</h2>
            <p>The file is read and forgotten. The job comparison runs on your own device. Text is sent to an AI service only when you ask for a rewrite, a letter or questions.</p>
          </div>
        </section>
      </main>
    </div>
  )
}
