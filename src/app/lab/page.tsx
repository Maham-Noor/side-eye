import type { Metadata } from 'next'
import { ButtonLab } from '@/components/lab/ButtonLab'
import { SiteHeader } from '@/components/ui/SiteHeader'

export const metadata: Metadata = {
  title: 'Button lab',
  description: 'Every state of the side-eye button, with ways to make it succeed or fail.',
}

export default function LabPage() {
  return (
    <>
      <SiteHeader current="/lab" />
      <ButtonLab />
    </>
  )
}
