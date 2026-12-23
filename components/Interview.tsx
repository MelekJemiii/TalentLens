'use client'
import { useEffect, useRef, useState } from 'react'
import { assistant, message } from '@/lib/api'
import type { Feedback, InterviewQuestion } from '@/lib/assistant'
import { plainFeedback, plainQuestions } from '@/lib/prepare'
import { toText, type Line } from '@/lib/resume'
import type { Job } from '@/lib/store'
import Icon from './Icon'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void
  onend: () => void
  onerror: (e: { error: string }) => void
}
const speech = () => (typeof window === 'undefined' ? undefined : ((window as never)['SpeechRecognition'] ?? (window as never)['webkitSpeechRecognition'])) as (new () => Recognition) | undefined

export default function Interview({ lines, job, ai, onQuestions, onAdd }: { lines: Line[]; job: Job | null; ai: boolean; onQuestions: (q: InterviewQuestion[]) => void; onAdd: () => void }) {
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [listening, setListening] = useState(false)
  const [voice, setVoice] = useState(false)
  const recognition = useRef<Recognition | null>(null)
  useEffect(() => (setVoice(Boolean(speech())), () => recognition.current?.stop()), [])

  if (!job || job.text.trim().length < 60) return <section className="panel stack"><h2>Rehearse the hard question</h2><p className="soft">Add an offer first. The questions come from that job and from your resume.</p><div><button className="btn btn-green" onClick={onAdd}>Add an offer</button></div></section>

  const questions = job.questions ?? plainQuestions(lines, job.text)
  const current = questions[Math.min(at, questions.length - 1)]
  const answer = answers[current.question] ?? ''
  const say = feedback[current.question]

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label)
    setError('')
    try {
      await work()
    } catch (e) {
      setError(message(e))
    }
    setBusy('')
  }
  const judge = () =>
    run('Listening back…', async () => {
      const result = ai ? await assistant<Feedback>({ task: 'feedback', resume: toText(lines), question: current.question, answer }) : plainFeedback(answer)
      setFeedback((f) => ({ ...f, [current.question]: result }))
    })
  const talk = () => {
    if (listening) return recognition.current?.stop()
    const Speech = speech()!
    const r = new Speech()
    const before = answer ? `${answer.trim()} ` : ''
    r.lang = navigator.language
    r.continuous = r.interimResults = true
    r.onresult = (e) => setAnswers((a) => ({ ...a, [current.question]: before + Array.from(e.results, (x) => x[0].transcript).join('') }))
    r.onend = () => setListening(false)
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'The microphone is blocked for this page. You can type your answer.' : 'The microphone stopped. You can type your answer.')
    recognition.current = r
    r.start()
    setListening(true)
    setError('')
  }

  return (
    <div className="two">
      <aside className="panel stack">
        <strong>{job.title}</strong>
        <ol className="qlist">
          {questions.map((q, i) => <li key={q.question}><button aria-pressed={i === at} onClick={() => (recognition.current?.stop(), setAt(i))}><span>{feedback[q.question] ? <Icon name="check" /> : i + 1}</span>{q.question}</button></li>)}
        </ol>
        {ai && <button className="btn" disabled={!!busy} onClick={() => run('Preparing…', async () => (onQuestions(await assistant({ task: 'questions', resume: toText(lines), job: job.text })), setAt(0)))}>{busy === 'Preparing…' ? busy : 'Other questions with AI'}</button>}
      </aside>
      <section className="panel ask-card stack">
        <span className="soft">Question {at + 1} of {questions.length}</span>
        <h3>{current.question}</h3>
        <p><strong>Tip.</strong> {current.tip}</p>
        <textarea className="input" rows={8} value={answer} placeholder={voice ? 'Press the microphone and answer out loud, or type' : 'Type your answer as you would say it'} onChange={(e) => setAnswers({ ...answers, [current.question]: e.target.value })} aria-label="Your answer" maxLength={4000} />
        <div className="row">
          {voice && <button className={`btn ${listening ? 'btn-dark' : ''}`} aria-pressed={listening} onClick={talk}><Icon name="mic" /> {listening ? 'Stop' : 'Answer out loud'}</button>}
          <button className="btn btn-green" disabled={!!busy || listening || answer.trim().length < 10} onClick={judge}>{busy === 'Listening back…' ? busy : 'How was it?'}</button>
          {at < questions.length - 1 && <button className="btn" onClick={() => (recognition.current?.stop(), setAt(at + 1))}>Next question</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {say && <div className="said"><div><strong>Keep</strong><p>{say.keep}</p></div><div><strong>Improve</strong><p>{say.improve}</p></div></div>}
        {voice && <p className="soft">Your browser turns speech into text. Some browsers, such as Chrome, use an online service for that.</p>}
      </section>
    </div>
  )
}
