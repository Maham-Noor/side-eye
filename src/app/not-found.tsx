import type { Metadata } from 'next'
import Link from 'next/link'
import { Stumble, stumbleAction } from '@/components/ui/Stumble'

export const metadata: Metadata = { title: 'Nothing here' }

export default function NotFound() {
  return (
    <Stumble mood="idle" headline="Nothing here.">
      <p>We looked everywhere, and this page does not exist.</p>
      <Link href="/" className={stumbleAction}>
        Look at a real page
      </Link>
    </Stumble>
  )
}
