import { deflateRawSync } from 'node:zlib'
import mammoth from 'mammoth'
import { Packer } from 'docx'
import { describe, expect, it } from 'vitest'
import { demand, timeline, unproven } from '../lib/checks'
import { isBomb, tooBig, typeOf } from '../lib/files'
import { parseResume } from '../lib/resume'
import { SAMPLE_JOB, SAMPLE_RESUME } from '../lib/sample'
import { clean, sampleWork } from '../lib/store'
import { buildWord } from '../lib/word'

const lines = parseResume(SAMPLE_RESUME)
const now = new Date('2026-12-23')
const dates = (...roles: string[]) => timeline(parseResume(`Ada\nExperience\n${roles.map((r) => `${r}\n- Built 3 tools`).join('\n')}`), now)

it('finds skills that no line shows', () => {
  expect(unproven(lines)).toContain('TypeScript')
  expect(unproven(lines)).not.toContain('React')
})

describe('timeline', () => {
  it('has nothing to say about the sample', () => expect(timeline(lines, now)).toEqual([]))
  it('names a gap with its months', () => expect(dates('Dev, Jan 2020 - Mar 2021', 'Dev, 02/2023 - present')).toEqual([expect.stringContaining('between March 2021 and February 2023')]))
  it('reads French', () => expect(dates('Dev, janvier 2018 à mars 2019', 'Dev, juin 2021 - aujourd’hui')[0]).toContain('March 2019 and June 2021'))
  it('does not call neighbouring years a gap', () => expect(dates('Dev, 2019 - 2021', 'Dev, 2022 - 2024')).toEqual([]))
  it('counts a year alone', () => expect(dates('Dev, 2019 - 2021', 'Intern, 2022', 'Dev, 2023 - 2024')).toEqual([]))
  it('sees a gap behind a longer job', () => expect(dates('Dev, 2015 - 2022', 'Side job, 2016 - 2017', 'Dev, 2023 - 2024')).toEqual([]))
  it('sees swapped years', () => expect(dates('Dev, 2024 - 2021')[0]).toContain('ends before it starts'))
})

it('sees a zip bomb that lies about its size', () => {
  const data = deflateRawSync(Buffer.alloc(3_000_000))
  const head = Buffer.alloc(30)
  const entry = Buffer.alloc(46)
  entry.write('PK\x01\x02', 0, 'latin1')
  entry.writeUInt16LE(8, 10)
  entry.writeUInt32LE(data.length, 20)
  entry.writeUInt32LE(5, 24)
  expect(tooBig(Buffer.concat([head, data, entry]), 1_000_000)).toBe(true)
})

it('counts what several offers ask for', () => {
  const rows = demand([SAMPLE_JOB, 'We need React and Kubernetes', 'Accounting with Excel'], ['React', 'Docker'])
  expect(rows[0]).toMatchObject({ offers: 2 })
  expect(rows.find((r) => r.skill === 'React')).toMatchObject({ offers: 2, have: true })
  expect(rows.find((r) => r.skill === 'Kubernetes')).toMatchObject({ have: false, near: 'Docker' })
})

it('writes a Word file that can be read back', async () => {
  const buffer = await Packer.toBuffer(buildWord(lines, 'side'))
  const { value } = await mammoth.extractRawText({ buffer })
  for (const l of lines.slice(3)) expect(value).toContain(l.text)
  expect(typeOf(buffer)).toContain('wordprocessingml')
  expect(isBomb(buffer, typeOf(buffer)!)).toBe(false)
})

describe('a saved copy', () => {
  it('comes back the same', () => expect(clean(JSON.parse(JSON.stringify(sampleWork())))).toEqual(sampleWork()))
  it.each([null, 5, [], {}, { lines: 'x' }, { lines: [{ kind: 'evil', text: 'x' }] }])('refuses %j', (v) => expect(clean(v)).toBeNull())
  it('drops what does not belong', () => {
    const w = clean({ lines: [{ kind: 'text', section: 'top', text: 'Ada', extra: 1 }], design: 'nope', jobs: [{ id: 4 }, { id: 'a', title: {}, questions: 'x' }], jobId: 'zz' })!
    expect(w).toMatchObject({ design: 'plain', jobId: 'a', jobs: [{ title: 'New job', questions: null }] })
    expect(w.lines[0]).not.toHaveProperty('extra')
  })
})
