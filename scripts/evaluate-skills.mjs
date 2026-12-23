// Measures how many of the skills in real job ads the app recognises.
// 1. Download data/train-00000-of-00001.parquet from https://huggingface.co/datasets/batuhanmtl/job-skill-set
// 2. Turn it into JSON lines: python -c "import pandas as p,ast; d=p.read_parquet('train.parquet'); d['job_skill_set']=d.job_skill_set.map(ast.literal_eval); d.to_json('ads.jsonl',orient='records',lines=True)"
// 3. npm run evaluate -- ads.jsonl
// Only the ads in test-ads.json count. The other half was used to complete the list.
import { readFileSync } from 'node:fs'
import { findSkills } from '../lib/skills.ts'

const [file] = process.argv.slice(2)
if (!file) {
  console.error('Usage: npm run evaluate -- <ads.jsonl>')
  process.exit(1)
}
const SOFT = /communicat|problem|adaptab|teamwork|collab|leadership|time manag|interperson|relationship|detail|organi[sz]ation|presentation|strategic think|analytical|motivat|flexib|creativ|independ|initiative|critical|professional|conflict|focus|attitude|integrity|task|self-|decision|prioriti|empath|accountab|influenc|curios|judg|ethic|goal|result|proactiv|listening|resilien|trust|autonom|ownership|mindset|team|positive|enthus|ambition|drive|stress|diploma|persua|degree|bachelor|years|experience|confidential|innovation|reliab|willing|bilingual|english|fluen|travel|discretion|resource|cultural|persist|assertiv|written|verbal|oral|emotional|multitask|learn/
const test = new Set(JSON.parse(readFileSync(new URL('./test-ads.json', import.meta.url), 'utf8')))
const ads = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((ad) => test.has(ad.job_id))
// The labels are often written without capitals.
const names = (skill) => [skill, skill.toUpperCase(), skill.replace(/(^| )\w/g, (m) => m.toUpperCase())].flatMap(findSkills)
let hit = 0
let all = 0
let two = 0
for (const ad of ads) {
  const text = `${ad.job_title}\n${ad.job_description}`
  const found = new Set(findSkills(text))
  if (found.size >= 2) two++
  for (const skill of ad.job_skill_set.map((s) => s.toLowerCase().trim())) {
    if (SOFT.test(skill) || !text.toLowerCase().includes(skill)) continue
    all++
    if (names(skill).some((n) => found.has(n))) hit++
  }
}
console.log(`${ads.length} ads, ${all} skills. Recognised: ${Math.round((100 * hit) / all)}%. Ads with at least two skills: ${Math.round((100 * two) / ads.length)}%`)
