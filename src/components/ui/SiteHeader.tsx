import Link from 'next/link'

export function SiteHeader({ isLab = false }: { isLab?: boolean }) {
  return (
    <header className="flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-7">
      <Link href="/" className="display rounded-full py-2 text-xl">
        side-eye
      </Link>
      <nav aria-label="Main">
        <Link
          href="/lab"
          aria-current={isLab ? 'page' : undefined}
          className="aria-[current=page]:bg-ink aria-[current=page]:text-pistachio inline-flex min-h-11 items-center rounded-full border-2 border-ink px-5 font-semibold transition-colors duration-200 hover:bg-ink hover:text-pistachio"
        >
          Button lab
        </Link>
      </nav>
    </header>
  )
}
