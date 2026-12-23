# TalentLens

**Upload your resume and see what works, what is missing, and how well it fits a job.**

![Results page with the overall score, strengths and areas to improve](docs/results.png)

## Features

- Score out of 100, strengths and areas to improve
- Skills found in the text (69 known skills, with their common spellings)
- Match with a job description: matched and missing skills
- PDF report to download

## Two ways to analyse

| | When | How |
|---|---|---|
| **Rules** | Always available, no key needed | 7 fixed checks: contact, experience, education, skills, numbers, links, length |
| **AI** | When `RAPIDAPI_KEY` is set | A Llama model writes the feedback. Its answer is validated, and the rules take over if it fails |

Resumes are read in memory and never saved. In AI mode the text is sent to the AI provider.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, pdf-parse, jsPDF, Vitest.

## Run it

You need Node.js 22.

```bash
git clone https://github.com/MelekJemiii/TalentLens.git
cd TalentLens
npm install
npm run dev                  # http://localhost:3000
```

`npm test` runs the unit tests, and `npm run build` makes a production build.
