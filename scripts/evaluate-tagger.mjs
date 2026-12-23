// Measures how many skills the list and the trained tagger find in job ads marked by people.
// npm run evaluate:tagger -- test.json     (from https://huggingface.co/datasets/jjzha/skillspan)
import { readFileSync } from 'node:fs'
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (s.startsWith('./') && !/\\.\\w+$/.test(s)) s += '.ts'
  const r = await next(s, c); return s.endsWith('.json') ? { ...r, importAttributes: { type: 'json' } } : r }`))
const { otherSkills } = await import('../lib/tagger.ts')
const { KNOWN_NAMES } = await import('../lib/skills.ts')

const [file] = process.argv.slice(2)
if (!file) {
  console.error('Usage: npm run evaluate:tagger -- <test.json>')
  process.exit(1)
}
const marked = (tags) => {
  const out = []
  tags.forEach((t, i) => (t === 'O' ? 0 : t === 'B' || tags[i - 1] === 'O' || !i ? out.push([i, i + 1]) : (out[out.length - 1][1] = i + 1)))
  return out
}
function listed(words) {
  const low = words.map((w) => w.toLowerCase())
  const out = []
  for (let i = 0; i < low.length; i++) for (let n = 4; n; n--) if (i + n <= low.length && KNOWN_NAMES.has(low.slice(i, i + n).join(' '))) { out.push([i, i + n]); i += n - 1; break }
  return out
}
/** Where the names that the app would show stand in the line. */
function shown(words) {
  const low = words.map((w) => w.toLowerCase())
  return otherSkills(words.join(' '), 50).flatMap((name) => {
    const n = name.toLowerCase().split(' ')
    const at = low.findIndex((_, i) => n.every((w, j) => low[i + j]?.includes(w)))
    return at < 0 ? [] : [[at, at + n.length]]
  })
}
const touch = (a, list) => list.some((b) => a[0] < b[1] && b[0] < a[1])
const sums = { 'our list': [0, 0, 0], 'list and tagger': [0, 0, 0] }
let all = 0
for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
  const ad = JSON.parse(line)
  const skills = marked(ad.tags_knowledge)
  const right = [...skills, ...marked(ad.tags_skill)]
  all += skills.length
  const list = listed(ad.tokens)
  const both = [...list, ...shown(ad.tokens).filter((s) => !touch(s, list))]
  for (const [name, found] of [['our list', list], ['list and tagger', both]]) {
    sums[name][0] += skills.filter((s) => touch(s, found)).length
    sums[name][1] += found.filter((s) => touch(s, right)).length
    sums[name][2] += found.length
  }
}
for (const [name, [hit, ok, n]] of Object.entries(sums)) console.log(`${name.padEnd(16)} finds ${Math.round((100 * hit) / all)}% of ${all} skills, ${Math.round((100 * ok) / n)}% of what it names is a skill`)
