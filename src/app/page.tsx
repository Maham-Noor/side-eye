import { LookDesk } from '@/components/home/LookDesk'
import { SiteHeader } from '@/components/ui/SiteHeader'
import { pageName, toPageUrl } from '@/lib/page-url'

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const { page } = await searchParams
  const shared = typeof page === 'string' ? toPageUrl(page) : null

  return (
    <>
      <SiteHeader />
      <LookDesk initialPage={shared ? pageName(shared) : ''} />
    </>
  )
}
