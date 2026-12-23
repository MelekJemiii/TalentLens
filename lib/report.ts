import { jsPDF } from 'jspdf'
import type { AnalysisResult } from './types'

const MARGIN = 20
const WIDTH = 210 - MARGIN * 2
const BOTTOM = 297 - 20

/** jsPDF's built-in fonts only cover Latin-1, so map or drop anything else. */
const latin1 = (text: string) =>
  text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\xFF\n]/g, '')

/** The A4 report behind the "Download PDF report" button. */
export function buildReport(result: AnalysisResult): jsPDF {
  const doc = new jsPDF()
  let y = 52

  const write = (text: string, size: number, bold = false, color: [number, number, number] = [55, 65, 81]) => {
    const style = () => doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color)
    style()
    for (const line of doc.splitTextToSize(latin1(text), WIDTH) as string[]) {
      if (y > BOTTOM) {
        doc.addPage()
        y = MARGIN + 5
        style()
      }
      doc.text(line, MARGIN, y)
      y += size * 0.52
    }
  }
  const section = (title: string, items: string[]) => {
    if (!items.length) return
    if (y + 18 > BOTTOM) {
      doc.addPage()
      y = MARGIN + 5
    }
    y += 6
    write(title, 13, true, [29, 78, 216])
    y += 1.5
    for (const item of items) {
      write(`- ${item}`, 10)
      y += 1.2
    }
  }

  doc.setFillColor(29, 78, 216).rect(0, 0, 210, 38, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(255, 255, 255)
  doc.text('TalentLens resume report', MARGIN, 20)
  doc.setFont('helvetica', 'normal').setFontSize(10).text(new Date().toISOString().slice(0, 10), MARGIN, 28)
  doc.setFont('helvetica', 'bold').setFontSize(24).text(`${result.score}/100`, 210 - MARGIN, 24, { align: 'right' })

  write(result.summary, 11)
  section('Strengths', result.strengths)
  section('Areas to improve', result.improvements)
  section('Skills detected', result.skills.length ? [result.skills.join(', ')] : [])
  if (result.jobMatch) {
    const { score, matched, missing, suggestions } = result.jobMatch
    section(`Job match: ${score}%`, [`Matched: ${matched.join(', ') || 'none'}`, `Missing: ${missing.join(', ') || 'none'}`, ...suggestions])
  }
  return doc
}
