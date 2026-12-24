import type { Metadata } from 'next'
import { ToolLab } from '@/components/lab/ToolLab'
import { SiteHeader } from '@/components/ui/SiteHeader'

export const metadata: Metadata = {
  title: 'Tool lab',
  description: 'The four states of a side-eye tool call, held still.',
}

export default function ToolPage() {
  return (
    <>
      <SiteHeader current="/tool" />
      <ToolLab />
    </>
  )
}
