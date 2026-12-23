'use client'
import { useMemo, useState } from 'react'
import { DESIGNS, designOf } from '@/lib/designs'
import { GAP, review, toText, type Line } from '@/lib/resume'
import { saveFile } from '@/lib/api'
import { remember, type Job, type Work } from '@/lib/store'
import Icon, { type IconName } from './Icon'
import Interview from './Interview'
import Letter from './Letter'
import Match from './Match'
import ResumeView from './ResumeView'
import Write from './Write'

export type Tab = 'write' | 'design' | 'match' | 'letter' | 'interview' | 'read'
const TABS: [Tab, string, IconName][] = [['write', 'Write', 'doc'], ['design', 'Design', 'grid'], ['match', 'Match a job', 'search'], ['letter', 'Letter', 'mail'], ['interview', 'Interview', 'mic'], ['read', 'Software view', 'check']]

export default function Editor({ work, ai, tab, onTab, onChange }: { work: Work; ai: boolean; tab: Tab; onTab: (tab: Tab) => void; onChange: (work: Work) => void }) {
  const [onMain, setOnMain] = useState(true)
  const [toast, setToast] = useState('')
  const job = work.jobs.find((j) => j.id === work.jobId) ?? null
  const version = !onMain && job?.lines ? job : null
  const lines = version?.lines ?? work.lines
  const result = useMemo(() => review(lines), [lines])

  const say = (text: string) => (setToast(text), setTimeout(() => setToast(''), 5000))
  const setJob = (change: Partial<Job>) => onChange({ ...work, jobs: work.jobs.map((j) => (j.id === job!.id ? { ...j, ...change } : j)) })
  const setLines = (next: Line[]) => (version ? setJob({ lines: next }) : onChange({ ...work, lines: next, history: remember(work.history.length ? work.history : remember([], result.score), review(next).score) }))
  const pickVersion = (id: string) => {
    setOnMain(id === 'main')
    if (id !== 'main') onChange({ ...work, jobId: id })
  }
  const makeVersion = () => {
    setJob({ lines: work.lines })
    setOnMain(false)
    onTab('write')
    say('This is a copy for this job. Your main resume stays as it is.')
  }

  const fileName = `${(lines[0]?.text || 'resume').replace(/[^\p{L}\d]+/gu, '-').toLowerCase()}`
  const download = async (as: 'pdf' | 'word') => {
    const gaps = lines.filter((l) => GAP.test(l.text)).length
    if (gaps) {
      onTab('write')
      return say(`Fill in the ${gaps === 1 ? 'gap' : `${gaps} gaps`} marked in orange first.`)
    }
    if (as === 'word') return word()
    const { buildResume } = await import('@/lib/pdf') // loaded on demand: jsPDF is large
    buildResume(lines, work.design).save(`${fileName}.pdf`)
  }
  const word = async () => {
    const { wordFile } = await import('@/lib/word') // also loaded on demand
    saveFile(await wordFile(lines, work.design), `${fileName}.docx`)
  }
  const report = async () => (await import('@/lib/report')).buildReport(lines, result).save(`${fileName}-report.pdf`)
  const versions = work.jobs.filter((j) => j.lines)

  return (
    <div className="editor">
      <div className="editor-top">
        <div className="tabs" role="tablist">
          {TABS.map(([id, label, icon]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => onTab(id)}><Icon name={icon} /> {label}</button>)}
        </div>
        <span className="push" />
        {versions.length > 0 && (
          <select className="input version" aria-label="Version" value={version?.id ?? 'main'} onChange={(e) => pickVersion(e.target.value)}>
            <option value="main">Main resume</option>
            {versions.map((j) => <option key={j.id} value={j.id}>For: {j.title}</option>)}
          </select>
        )}
        <button className="btn" onClick={() => download('word')}><Icon name="doc" /> Word</button>
        <button className="btn btn-green" onClick={() => download('pdf')}><Icon name="save" /> Download PDF</button>
      </div>

      {tab === 'write' && <Write key={version?.id ?? 'main'} lines={lines} result={result} job={job?.text ? job : null} ai={ai} before={version ? undefined : work.history.length ? work.history[0].score : undefined} onLines={setLines} onTab={onTab} />}
      {tab === 'design' && (
        <div className="two">
          <aside className="panel stack">
            <h2 style={{ fontSize: '1.75rem' }}>Same words, another look</h2>
            <div className="choices">
              {DESIGNS.map((d) => (
                <button key={d.id} aria-pressed={work.design === d.id} onClick={() => onChange({ ...work, design: d.id })}>
                  <span className="swatch" style={{ background: d.id === 'side' ? `linear-gradient(90deg, ${d.band} 32%, ${d.paper} 0)` : d.id === 'big' ? `linear-gradient(${d.band} 38%, ${d.paper} 0)` : d.paper }} />
                  <span><strong>{d.title}</strong><br /><span className="soft">{d.about}</span></span>
                </button>
              ))}
            </div>
            <p className="soft">The PDF keeps real text, so software can read it. The preview shows the first page.</p>
          </aside>
          <div className="stage"><div><ResumeView lines={lines} design={designOf(work.design).id} /></div></div>
        </div>
      )}
      {tab === 'match' && <Match main={work.lines} jobs={work.jobs} job={job} onPick={(id) => (onChange({ ...work, jobId: id }), setOnMain(!work.jobs.find((j) => j.id === id)?.lines))} onJobs={(jobs, jobId) => onChange({ ...work, jobs, jobId })} onVersion={makeVersion} />}
      {tab === 'letter' && <Letter key={job?.id} lines={job?.lines ?? work.lines} job={job} ai={ai} onLetter={(letter) => setJob({ letter })} onAdd={() => onTab('match')} />}
      {tab === 'interview' && <Interview key={job?.id} lines={job?.lines ?? work.lines} job={job} ai={ai} onQuestions={(questions) => setJob({ questions })} onAdd={() => onTab('match')} />}
      {tab === 'read' && (
        <div className="two">
          <aside className="panel stack">
            <h2 style={{ fontSize: '1.75rem' }}>What the software reads</h2>
            <p className="soft">Many companies let a program read your file first. This is what it can find in yours.</p>
            <button className="btn" onClick={() => navigator.clipboard.writeText(toText(lines)).then(() => say('Text copied'))}>Copy the plain text</button>
            <button className="btn" onClick={report}>Download the full report</button>
          </aside>
          <section className="panel">
            <ul className="fits">
              {([['Name', lines[0]?.text], ['E-mail', result.contact.email], ['Phone', result.contact.phone], ['Links', result.contact.links.join(', ')], ['Headings', lines.filter((l) => l.kind === 'heading').map((l) => l.text).join(', ')], ['Skills', result.skills.join(', ')], ['Length', `${result.words} words`]] as const).map(([label, value]) => (
                <li key={label} data-fit={value ? '' : 'absent'}><strong>{label}</strong><p>{value || 'Not found. Add it, in plain text.'}</p></li>
              ))}
            </ul>
          </section>
        </div>
      )}
      {toast && <p className="toast" role="status">{toast}</p>}
    </div>
  )
}
