import type { CSSProperties } from 'react'
import { designOf, NARROW, type DesignId } from '@/lib/designs'
import { structure, type Line, type Section } from '@/lib/resume'

function Part({ section, split = false }: { section: Section; split?: boolean }) {
  const lines = split ? section.lines.flatMap((l) => (l.text.includes(',') ? l.text.split(',').map((t, i) => ({ ...l, id: l.id * 100 + i, text: t.trim() })) : [l])) : section.lines
  return (
    <>
      <h5>{section.title}</h5>
      <ul>
        {lines.map((l, i) => (l.kind === 'bullet' ? <li key={l.id}>{l.text}</li> : <p key={l.id} style={lines[i + 1]?.kind === 'bullet' ? { fontWeight: 700 } : undefined}>{l.text}</p>))}
      </ul>
    </>
  )
}

/** The first page of the resume in a design, at any width. lib/pdf.ts draws the same thing as a PDF. */
export default function ResumeView({ lines, design: id }: { lines: Line[]; design: DesignId }) {
  const d = designOf(id)
  const { name, role, contact, sections } = structure(lines)
  const style = { '--paper': d.paper, '--mini-ink': d.ink, '--mini-soft': d.soft, '--accent': d.accent, '--band': d.band, '--band-ink': d.bandInk } as CSSProperties
  if (id === 'side')
    return (
      <div className="mini" style={style}>
        <div className="mini-side" style={{ height: '100%' }}>
          <aside>
            {contact.length > 0 && <><h5>Contact</h5>{contact.map((c) => <p key={c}>{c}</p>)}</>}
            {sections.filter((s) => NARROW.includes(s.id)).map((s, i) => <Part key={i} section={s} split />)}
          </aside>
          <div className="mini-body">
            <h4>{name}</h4>
            <p className="faint">{role}</p>
            {sections.filter((s) => !NARROW.includes(s.id)).map((s, i) => <Part key={i} section={s} />)}
          </div>
        </div>
      </div>
    )
  const head = (
    <>
      <h4>{name}</h4>
      <p className={id === 'big' ? '' : 'faint'}>{role}</p>
      <p className={id === 'big' ? '' : 'faint'}>{contact.join('   ')}</p>
    </>
  )
  return (
    <div className="mini" style={style}>
      <div className={`mini-${id}`}>
        {id === 'big' && <header>{head}</header>}
        <div className="mini-body">
          {id !== 'big' && head}
          {sections.map((s, i) => <Part key={i} section={s} />)}
        </div>
      </div>
    </div>
  )
}
