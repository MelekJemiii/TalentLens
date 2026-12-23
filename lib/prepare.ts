// Letters, questions and feedback without AI. Everything here comes from the resume and the offer.
import type { Feedback, InterviewQuestion } from './assistant'
import { matchSkills } from './job'
import { GAP, hasResult, review, structure, WEAK, type Line } from './resume'
import { findSkills } from './skills'

export const VERBS = ['Built', 'Led', 'Improved', 'Cut', 'Wrote', 'Launched'] as const

/** "Responsible for the website" -> "Improved the website, [result]". The gap is for the person to fill in. */
export function startWith(verb: string, text: string): string {
  const rest = text.replace(WEAK, '').replace(/^\s*(?:for|of|with|on|in|to|de|du|des|la|le|les)?\s+/i, '').replace(/^(I|my|we|our)\s+/i, '')
  const line = `${verb} ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`.trim()
  return hasResult(line) || GAP.test(line) ? line : `${line.replace(/[.;,\s]+$/, '')}, [result]`
}

/** The lines that best answer this offer: they share its skills, and they show a result. */
export function bestLines(lines: Line[], job: string, count = 2): string[] {
  const wanted = findSkills(job)
  const { issues } = review(lines)
  return lines
    .filter((l) => l.kind === 'bullet' && !GAP.test(l.text))
    .map((l) => ({ text: l.text.replace(/[.;]+$/, ''), points: findSkills(l.text).filter((s) => wanted.includes(s)).length * 2 + (hasResult(l.text) ? 2 : 0) - (issues.get(l.id)?.filter((i) => i !== 'number').length ?? 0) * 2 }))
    .filter((l) => l.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, count)
    .map((l) => l.text)
}

const and = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

export function plainLetter(lines: Line[], job: string, title: string): string {
  const { name, role } = structure(lines)
  const { matched } = matchSkills(review(lines).skills, job)
  const proof = bestLines(lines, job)
  return [
    'Hello,',
    `I would like to apply for the ${title.toLowerCase()} position.${role ? ` I work as a ${role.replace(/,.*$/, '').toLowerCase()}.` : ''}`,
    matched.length ? `Your offer mentions ${and(matched.slice(0, 5))}. I have used ${matched.length === 1 ? 'it' : 'them'} in my work.` : '',
    proof.length ? `Two things from my experience that may help you:\n${proof.map((p) => `- ${p}`).join('\n')}` : '',
    '[Say in one sentence why this company, and not another one.]',
    'I would be glad to tell you more. When would suit you for a short call?',
    `Best regards,\n${name}`,
  ].filter(Boolean).join('\n\n')
}

export function plainQuestions(lines: Line[], job: string): InterviewQuestion[] {
  const { missing, matched } = matchSkills(review(lines).skills, job)
  const [best] = bestLines(lines, job, 1)
  const weak = lines.find((l) => l.kind === 'bullet' && !hasResult(l.text))
  return [
    best && { question: `Your resume says: "${best}". How did you do it?`, tip: 'Say where you started, what you did yourself, and the result at the end.' },
    missing[0] && { question: `This job uses ${missing[0]}, and I don’t see it in your resume. How would you handle that?`, tip: 'Say it plainly, then name the closest thing you have done and how you would learn the rest.' },
    matched[0] && { question: `Tell me about a problem you solved with ${matched[0]}.`, tip: 'Choose one problem. Spend most of your time on what you decided and why.' },
    weak && { question: `"${weak.text.slice(0, 120)}". What changed thanks to you?`, tip: 'This line has no result in your resume. Prepare a figure or a concrete example.' },
    { question: 'Tell me about something that went wrong at work. What did you do?', tip: 'Take a real one. Say what you learned and what you do differently now.' },
    { question: 'Why this job, and why now?', tip: 'Link one thing in the offer to one thing you want to do more of.' },
  ].filter((q): q is InterviewQuestion => Boolean(q)).slice(0, 5)
}

/** Simple checks on an answer: length, a figure, and who did the work. */
export function plainFeedback(answer: string): Feedback {
  const words = answer.trim().split(/\s+/).length
  const own = /\b(I|je|j'ai|j’ai)\b/i.test(answer)
  const figure = hasResult(answer)
  const keep = figure ? 'You give a figure. People remember it.' : own ? 'You say what you did yourself.' : words >= 60 ? 'You take the time to explain.' : 'It is short and easy to follow.'
  const improve =
    words < 40 ? 'Say more. Give the situation, what you did, and how it ended.'
    : words > 260 ? 'Cut it. Aim for about a minute and a half, and keep the result.'
    : !own ? 'Say "I", not "we". They want to know your part.'
    : !figure ? 'Finish with a result: how many, how much, or how fast.'
    : 'Repeat the result at the end, so that they leave with it.'
  return { keep, improve }
}
