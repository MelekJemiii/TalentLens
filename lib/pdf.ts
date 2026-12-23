import { jsPDF } from 'jspdf'
import { designOf, NARROW, type DesignId } from './designs'
import { latin1 } from './report'
import { structure, type Line, type Section } from './resume'

const [PAGE_W, PAGE_H] = [210, 297]
const BOTTOM = PAGE_H - 16

/** The resume as a real PDF, with text that recruiting software can read, in the design that was chosen. */
export function buildResume(lines: Line[], designId: DesignId): jsPDF {
  const design = designOf(designId)
  const { name, role, contact, sections } = structure(lines)
  const doc = new jsPDF()
  doc.setProperties({ title: `${latin1(name)}, resume` })

  const paint = () => {
    if (design.paper !== '#ffffff') doc.setFillColor(design.paper).rect(0, 0, PAGE_W, PAGE_H, 'F')
    if (designId === 'side') doc.setFillColor(design.band!).rect(0, 0, 66, PAGE_H, 'F')
  }
  paint()

  /** Writes down one column, and continues on the next page when it is full. */
  const column = (x: number, width: number, top: number, firstPage = 1) => {
    let y = top
    let page = firstPage
    const next = () => {
      page++
      if (page > doc.getNumberOfPages()) {
        doc.addPage()
        paint()
      }
      doc.setPage(page)
      y = 18
    }
    const text = (value: string, size: number, color: string, { bold = false, indent = 0, gap = 1.4, keep = 0 } = {}) => {
      const style = () => doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color)
      doc.setPage(page)
      style()
      const height = size * 0.47
      const rows = doc.splitTextToSize(latin1(value), width - indent) as string[]
      if (y + rows.length * height + keep > BOTTOM && rows.length < 6) next()
      for (const row of rows) {
        if (y + height > BOTTOM) next()
        style()
        doc.text(row, x + indent, y + height * 0.8)
        y += height
      }
      y += gap
    }
    const section = ({ title, lines: content }: Section, ink = design.ink, soft = design.soft, accent = design.accent) => {
      y += 4
      text(title, 12.5, accent, { bold: true, gap: designId === 'plain' ? 0.8 : 1.6, keep: 12 })
      if (designId === 'plain') {
        doc.setDrawColor(accent).setLineWidth(0.4).line(x, y, x + width, y)
        y += 2.4
      }
      content.forEach((line, i) => {
        if (line.kind === 'bullet') {
          doc.setPage(page)
          if (y + 5 > BOTTOM) next()
          doc.setFillColor(soft).circle(x + 1.3, y + 2.2, 0.55, 'F')
          text(line.text, 10, ink, { indent: 4.5, gap: 1.1 })
        } else {
          const title = content[i + 1]?.kind === 'bullet'
          text(line.text, 10, ink, { bold: title, gap: title ? 1.2 : 1.1, keep: title ? 6 : 0 })
        }
      })
    }
    return { text, section, at: () => ({ y, page }), space: (n: number) => (y += n) }
  }

  if (designId === 'side') {
    const left = column(12, 44, 18)
    const right = column(76, 118, 18)
    right.text(name, 25, design.ink, { bold: true, gap: 1.5 })
    if (role) right.text(role, 12, design.soft, { gap: 3 })
    const white = design.bandInk!
    if (contact.length) left.section({ id: 'other', title: 'Contact', lines: contact.map((text, id) => ({ id, kind: 'text', section: 'other', text })) }, white, white, '#7fe3bf')
    for (const s of sections) {
      if (!NARROW.includes(s.id)) right.section(s)
      // In a narrow column, a list of skills reads better one per line.
      else left.section({ ...s, lines: s.lines.flatMap((l) => (l.text.includes(',') && l.text.split(',').every((t) => t.length < 28) ? l.text.split(',').map((t) => ({ ...l, kind: 'text' as const, text: t.trim() })) : [l])) }, white, white, '#7fe3bf')
    }
    return doc
  }

  const margin = 20
  const body = column(margin, PAGE_W - margin * 2, 18)
  if (designId === 'big') {
    doc.setFont('helvetica', 'bold').setFontSize(40)
    const rows = doc.splitTextToSize(latin1(name), PAGE_W - margin * 2) as string[]
    doc.setFillColor(design.band!).rect(0, 0, PAGE_W, 36 + rows.length * 15 + (role ? 6 : 0), 'F')
    body.text(name, 40, design.bandInk!, { bold: true, gap: 2 })
    if (role) body.text(role, 13, design.bandInk!)
    body.text(contact.join('   '), 10, design.bandInk!)
    body.space(14)
  } else {
    body.text(name, 26, designId === 'night' ? design.accent : design.ink, { bold: true, gap: 1.5 })
    if (role) body.text(role, 12, design.soft)
    if (contact.length) body.text(contact.join('   '), 10, design.soft, { gap: 3 })
  }
  sections.forEach((s) => body.section(s))
  return doc
}
