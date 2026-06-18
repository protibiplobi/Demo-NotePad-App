import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Notepad — Your thoughts, polished',
  description: 'A minimal notepad with AI grammar polish',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
