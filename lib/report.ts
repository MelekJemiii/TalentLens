import { jsPDF } from 'jspdf'
import { ADVICE, type Line, type Review } from './resume'

const MARGIN = 20
const WIDTH = 210 - MARGIN * 2
const BOTTOM = 297 - 20
type RGB = [number, number, number]
const BLACK: RGB = [0, 0, 0]
const RED: RGB = [200, 30, 43]
const GREEN: RGB = [11, 122, 67]
const GREY: RGB = [86, 97, 106]

/** jsPDF's built-in fonts only cover Latin-1, so map or drop anything else. */
export const latin1 = (text: string) =>
  text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\xFF\n]/g, '')

/** The A4 report behind the "Download report" button. */
export function buildReport(lines: Line[], result: Review): jsPDF {
  const doc = new jsPDF()
  let y = MARGIN + 4
  const write = (text: string, size = 10, color: RGB = BLACK, bold = false, gap = 2) => {
    const style = () => doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
    style()
    for (const row of doc.splitTextToSize(latin1(text), WIDTH) as string[]) {
      if (y > BOTTOM) {
        doc.addPage()
        y = MARGIN + 4
        style()
      }
      doc.text(row, MARGIN, y)
      y += size * 0.5
    }
    y += gap
  }

  write(lines[0]?.text ?? 'Your resume', 11, GREY, false, 8)
  write(`${result.score} / 100`, 34, BLACK, true, 4)
  for (const p of result.parts) write(`${p.title}: ${p.points} / ${p.max}. ${p.detail}.`)
  if (result.gaps.length) write(`Add ${result.gaps.join(', ')}.`, 10, RED)

  y += 4
  write('Line by line', 14, BLACK, true, 3)
  for (const line of lines.filter((l) => l.kind === 'bullet')) {
    const issues = result.issues.get(line.id) ?? []
    write(line.text, 10, issues.length ? BLACK : GREEN, false, 0.5)
    if (issues.length) write(issues.map((i) => ADVICE[i]).join(' '), 9, RED, false, 3)
    else y += 2.5
  }
  y += 4
  write('Skills recognised', 14, BLACK, true, 3)
  write(result.skills.join(', ') || 'None')
  return doc
}
