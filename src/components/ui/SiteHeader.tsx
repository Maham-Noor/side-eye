import Link from 'next/link'

const labs = [
  { href: '/lab', name: 'Button lab' },
  { href: '/tool', name: 'Tool lab' },
] as const

export function SiteHeader({ current }: { current?: (typeof labs)[number]['href'] }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-5 sm:px-10 sm:pt-7">
      <Link href="/" className="display inline-flex min-h-11 items-center rounded-full text-xl">
        side-eye
      </Link>
      <nav aria-label="Main" className="flex gap-2">
        {labs.map(({ href, name }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === current ? 'page' : undefined}
            className="aria-[current=page]:bg-ink aria-[current=page]:text-pistachio inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 font-semibold transition-colors duration-200 hover:bg-ink hover:text-pistachio sm:px-5"
          >
            {name}
          </Link>
        ))}
      </nav>
    </header>
  )
}
