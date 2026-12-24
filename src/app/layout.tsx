import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'side-eye', template: '%s · side-eye' },
  description: 'A critic that gives your web page the side-eye.',
}

export const viewport: Viewport = { themeColor: '#d9efb3' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
