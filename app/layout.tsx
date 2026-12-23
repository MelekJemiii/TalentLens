import type { Metadata } from 'next'
import '@fontsource-variable/hanken-grotesk'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')),
  title: { default: 'TalentLens: a resume that answers the job', template: '%s | TalentLens' },
  description: 'Write, score, rewrite and match your resume in one editor, then get the PDF, the letter and the interview questions.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
