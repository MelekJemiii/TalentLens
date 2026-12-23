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
| **Design** | Four layouts with the same words. The PDF keeps real text, so recruiting software can read it. There is a Word file too. |
| **Questions to expect** | Long holes between two periods, years that are swapped, and skills you list but never show at work. |
| **Match a job** | The skills an offer names, and your best proof for each line of it. That comparison uses a small AI model (MiniLM, 23 MB) that runs in your browser. |
| **All your offers** | What the offers you saved ask for together, and what is not in your resume yet. |
| **Versions** | One copy of your resume per job. The main one never changes. |
| **Letter** | From your best lines, or written by the AI from the same facts. |
| **Interview** | Five questions from the offer and your resume. Answer out loud or in writing, and hear what to keep and what to improve. |
| **Software view** | What a program finds in your file, and what it misses. |

There is no account. Your work stays in your browser, and one button deletes it. "Save a copy" makes a file you can open on another device. The server turns a file into text and
keeps nothing. Text goes to the AI service only when you ask for it.

## Run it

```bash
npm install
npm run dev
```

Without a key, everything works except the AI rewrites: letters, questions and feedback then come from rules. To add AI, copy `.env.example` to `.env.local` and add a free [Groq key](https://console.groq.com/keys), or point `AI_BASE_URL` to any OpenAI-compatible API, such as Ollama.

## How well it reads an offer

It knows 279 skills in 12 fields, in English and French. The test uses 584 real offers that were not looked at while writing the list:

| | First version | Now |
| --- | --- | --- |
| Skills recognised | 4% | 51% |
| Offers with at least two skills found | 9% | 96% |

The skills in those offers were marked by an AI, not by people, so read this as a comparison and not as an exact mark. Soft skills, such as teamwork, are left out on purpose. Repeat it with `npm run evaluate -- ads.jsonl`; the script says where the offers come from.

A list only finds what is on it. A small model (84 KB, `lib/tagger.ts`) also recognises tools that are not, from the way they are written and the words around them. On 1,174 skills that people marked in other offers ([SkillSpan](https://huggingface.co/datasets/jjzha/skillspan), CC BY 4.0), the list alone finds 34%, and both together 50%. About a third of what they name is not a skill, so the finds of the model are shown apart. `npm run evaluate:tagger -- test.json` repeats this test, and `scripts/train-tagger.py` the training.

## Security

- A content policy limits what a page may load, and other sites cannot call the server for you.
- A file is recognised by its content, not by its name. A Word file that unpacks to more than 80 MB is refused, also when it lies about its size.
- A saved copy is checked before the app uses it.
- Requests are limited per address, and AI calls also per day.

## How it is built

Next.js 16, React 19, TypeScript, Zod, Transformers.js, pdf-parse, mammoth, jsPDF, docx.

| File | Role |
| --- | --- |
| `lib/resume.ts` | Splits the text into lines, finds the issues, scores |
| `lib/skills.ts` | The skills, and which ones are close |
| `lib/checks.ts` | Dates, skills without proof, and what several offers ask for |
| `lib/word.ts` | The Word file |
| `lib/headers.mjs`, `lib/files.ts` | Security headers, and what a file really is |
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
- Half of the skills in an offer can still be missed, mostly rare ones or long descriptions of a task.
- Issues are found in English and French. The meaning match works best in English.
- The PDF uses a standard font, so it can only write Latin letters.
- Speaking works in browsers with speech recognition. Chrome uses an online service for it.
- A PDF that is only a picture cannot be read.
- The AI check covers numbers and tools, not every word. Read a rewrite before you use it.
