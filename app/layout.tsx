import type { Metadata } from 'next'
import '@fontsource-variable/hanken-grotesk'
import './globals.css'

export const metadata: Metadata = {
  title: 'TalentLens: a resume that answers the job',
  description: 'Write, score, rewrite and match your resume in one editor, then get the PDF, the letter and the interview questions.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
