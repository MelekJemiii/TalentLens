import type { Metadata } from 'next'
import Link from 'next/link'
import { SKILL_COUNT } from '@/lib/skills'

export const metadata: Metadata = { title: 'How it works', description: 'How the score is made, how well TalentLens reads job offers, and what the AI may not do.' }

const SCORE = [[30, 'Basics', 'contact details, headings, length'], [25, 'Results', 'six lines in ten show a number'], [25, 'Wording', 'short, direct, no clichés'], [20, 'Skills', 'ten skills are enough']] as const
const RESULTS = [
  ['Offers where it finds at least two skills', 'before', 9, 96],
  ['Skills it recognises in those offers', 'before', 4, 51],
  ['Skills that people marked in other offers', 'with the list alone', 34, 50],
] as const

export default function Page() {
  return (
    <>
      <header className="dark">
        <div className="wrap top"><Link className="logo" href="/">TalentLens</Link><span className="push" /><Link className="btn btn-mint" href="/">Open the editor</Link></div>
      </header>
      <main>
        <section className="sec wrap">
          <div className="split"><h1 className="page-title">No secret formula</h1><p>The score is four sums you can check. It is a guide, not what one recruiter’s software will say.</p></div>
          <div className="weights">{SCORE.map(([points, title, about]) => <div key={title} style={{ flex: points }}><strong>{points}</strong><span><b>{title}</b><br />{about}</span></div>)}</div>
        </section>
        <section className="dark">
          <div className="sec wrap">
            <div className="split"><h2>It reads offers from any trade</h2><p>It knew software only. It now knows {SKILL_COUNT} skills in 12 fields, in English and French.</p></div>
            <dl className="compare">
              {RESULTS.map(([name, what, before, now]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd><span><i style={{ width: `${before}%` }} /></span><span>{before}% {what}</span></dd>
                  <dd className="now"><span><i style={{ width: `${now}%` }} /></span><strong>{now}% now</strong></dd>
                </div>
              ))}
            </dl>
            <p className="fine" style={{ marginTop: 28, maxWidth: '70ch' }}>Measured on 584 real offers for computing, sales, finance and human resources that we did not look at while writing the list. An AI marked the skills in them, not people, so read this as a comparison and not as an exact mark. Soft skills, such as teamwork, are left out on purpose.</p>
            <p className="fine" style={{ marginTop: 14, maxWidth: '70ch' }}>For the last line, people marked 1,174 skills in other offers (SkillSpan, CC BY 4.0). There, a small model that we trained on 7,974 lines of job offers helps the list: it recognises a tool from the way it is written and the words around it. About a third of what the two name together is not a skill, so its finds are shown apart.</p>
          </div>
        </section>
        <section className="sec wrap three">
          <div><h3>The AI has two locks</h3><p>A number that is not in your resume becomes a gap in orange. A tool you never named is refused. Other words are not checked, so read before you use them.</p></div>
          <div><h3>The comparison stays here</h3><p>A small model on your device looks for the line that proves each thing they ask. It works best in English.</p></div>
          <div><h3>Dates and lists too</h3><p>It points at long holes between two periods, and at skills that you list but never show at work.</p></div>
        </section>
      </main>
    </>
  )
}
