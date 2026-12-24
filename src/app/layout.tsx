import type { Metadata, Viewport } from 'next'
import { Anybody, Familjen_Grotesk } from 'next/font/google'
import type { ReactNode } from 'react'
import { MotionProvider } from '@/components/MotionProvider'
import './globals.css'

const anybody = Anybody({ subsets: ['latin'], axes: ['wdth'], variable: '--font-anybody' })
const familjen = Familjen_Grotesk({ subsets: ['latin'], variable: '--font-familjen' })

export const metadata: Metadata = {
  title: { default: 'side-eye', template: '%s · side-eye' },
  description: 'A critic that gives your web page the side-eye.',
}

export const viewport: Viewport = { themeColor: '#d9efb3' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${anybody.variable} ${familjen.variable}`}>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
