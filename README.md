# TalentLens

See your resume the way a recruiter does, fix it on the page, and compare it with a job offer.

![Home page](docs/home.png)
![A resume being fixed](docs/review.png)

## What it does

- **Reads your PDF** and shows it line by line. Red lines have something to fix, and each one says what.
- **Scores it out of 100**: basics, results, wording, skills. Every point is explained, and the score follows as you edit.
- **Rewrites weak lines with AI.** The app checks each answer: a number that is not in your resume becomes `[number]`, and a rewrite that names a tool you never mentioned is refused.
- **Compares it with a job offer** in two ways: named skills, and meaning. The second uses a small AI model (MiniLM, 23 MB) that runs in your browser.
- **Writes a cover letter and interview questions** from your resume and the offer.
- **Software view**: the name, e-mail, headings and skills that can be found in the plain text.
- **PDF report** to download.

Resumes are not stored on the server. Text goes to the AI service only when you ask for a rewrite, a letter or questions.

## Run it

```bash
npm install
npm run dev
```

Everything except rewrites, letters and questions works without a key. For those, copy `.env.example` to `.env.local` and add a free [Groq key](https://console.groq.com/keys), or point `AI_BASE_URL` to any OpenAI-compatible API, such as Ollama.

## How it is built

Next.js 16, React 19, TypeScript, Zod, Transformers.js, pdf-parse, jsPDF.

| File | Role |
| --- | --- |
| `lib/resume.ts` | Splits the text into lines, finds the issues, scores |
| `lib/job.ts` | Skill match and meaning match |
| `lib/meaning.ts` | The model that runs in the browser |
| `lib/assistant.ts` | AI tasks and the check against made-up content |
| `lib/llm.ts` | Asks for JSON that follows a schema, and checks it |

`npm test` runs the tests.

## Limits

- Scores come from simple rules. They are a guide, not what a given recruiter's software will say.
- Issues are found in English and French. The meaning match works best in English.
- A PDF that is only a picture cannot be read.
- The AI check covers numbers and tools, not every word. Read a rewrite before you use it.
