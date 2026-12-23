import { AlignmentType, BorderStyle, Document, HeadingLevel, LevelFormat, Packer, Paragraph, TextRun } from 'docx'
import { designOf, type DesignId } from './designs'
import { structure, type Line } from './resume'

/** The resume as a Word file: one column and real headings, which every program can read and every recruiter can edit. */
export function buildWord(lines: Line[], designId: DesignId): Document {
  const { name, role, contact, sections } = structure(lines)
  // Word files are printed and edited, so they stay dark on white in every design.
  const accent = (designId === 'night' ? '#14201c' : designOf(designId).accent).slice(1)
  const text = (value: string, size: number, more: { bold?: boolean; color?: string } = {}) => new TextRun({ text: value, size: size * 2, ...more })
  const body = [
    new Paragraph({ heading: HeadingLevel.TITLE, spacing: { after: 40 }, children: [text(name, 26, { bold: true, color: accent })] }),
    ...(role ? [new Paragraph({ spacing: { after: 40 }, children: [text(role, 13, { color: '4A5A54' })] })] : []),
    ...(contact.length ? [new Paragraph({ spacing: { after: 120 }, children: [text(contact.join('  |  '), 10.5, { color: '4A5A54' })] })] : []),
    ...sections.flatMap((section) => [
      new Paragraph({ heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 240, after: 80 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color: accent } }, children: [text(section.title, 14, { bold: true, color: accent })] }),
      ...section.lines.map((line, i) => {
        const title = line.kind !== 'bullet' && section.lines[i + 1]?.kind === 'bullet'
        return new Paragraph({ spacing: { before: title ? 100 : 0, after: 50 }, keepNext: title, ...(line.kind === 'bullet' && { numbering: { reference: 'points', level: 0 } }), children: [text(line.text, 11, { bold: title })] })
      }),
    ]),
  ]
  return new Document({
    title: `${name}, resume`,
    creator: name,
    styles: { default: { document: { run: { font: 'Calibri' } } } },
    numbering: { config: [{ reference: 'points', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1130, right: 1130 } } }, children: body }],
  })
}
export const wordFile = (lines: Line[], design: DesignId): Promise<Blob> => Packer.toBlob(buildWord(lines, design))
