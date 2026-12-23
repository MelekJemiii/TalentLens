import type { Metadata } from 'next'
import '@fontsource-variable/lexend'
import './globals.css'

export const metadata: Metadata = {
  title: 'TalentLens: is your resume clear enough?',
  description: 'See your resume the way a recruiter does, fix it line by line and compare it with a job offer.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
