# TalentLens

**A resume that answers the job.** Write, score, rewrite and match your resume in one editor, then get the PDF, the
letter and the interview questions.

![The editor: score, resume and job side by side](docs/review.png)

## What it does

| | |
|---|---|
| **Write** | Open a PDF or a Word file and edit it on the page. Weak lines are underlined, each with its reason, and the score follows every change. |
| **Score** | Basics, results, wording and skills, out of 100. Every point is explained. |
| **Rewrite** | Pick a strong verb, or ask the AI for a clear, another or a shorter version. A number that is not in your resume becomes a gap in orange, and a tool you never mentioned is refused. |
| **Design** | Four layouts with the same words. The PDF keeps real text, so recruiting software can read it. |
| **Match a job** | The skills an offer names, and your best proof for each line of it. That comparison uses a small AI model (MiniLM, 23 MB) that runs in your browser. |
| **Versions** | One copy of your resume per job. The main one never changes. |
| **Letter** | From your best lines, or written by the AI from the same facts. |
| **Interview** | Five questions from the offer and your resume. Answer out loud or in writing, and hear what to keep and what to improve. |
| **Software view** | What a program finds in your file, and what it misses. |

There is no account. Your work stays in your browser, and one button deletes it. The server turns a file into text and
keeps nothing. Text goes to the AI service only when you ask for it.

## Run it

```bash
npm install
npm run dev
```

Without a key, everything works except the AI rewrites: letters, questions and feedback then come from rules. To add AI, copy `.env.example` to `.env.local` and add a free [Groq key](https://console.groq.com/keys), or point `AI_BASE_URL` to any OpenAI-compatible API, such as Ollama.

## How it is built

Next.js 16, React 19, TypeScript, Zod, Transformers.js, pdf-parse, mammoth, jsPDF.

| File | Role |
| --- | --- |
| `lib/resume.ts` | Splits the text into lines, finds the issues, scores |
| `lib/job.ts` | Skill match and meaning match |
| `lib/prepare.ts` | Letters, questions and feedback without AI |
| `lib/pdf.ts`, `lib/designs.ts` | The four designs and the PDF |
| `lib/store.ts` | What is kept in the browser |
| `lib/meaning.ts` | The model that runs in the browser |
| `lib/assistant.ts` | AI tasks and the check against made-up content |
| `lib/llm.ts` | Asks for JSON that follows a schema, and checks it |

`npm test` runs the tests.

## Limits

- Scores come from simple rules. They are a guide, not what a given recruiter's software will say.
- Issues are found in English and French. The meaning match works best in English.
- The PDF uses a standard font, so it can only write Latin letters.
- Speaking works in browsers with speech recognition. Chrome uses an online service for it.
- A PDF that is only a picture cannot be read.
- The AI check covers numbers and tools, not every word. Read a rewrite before you use it.
