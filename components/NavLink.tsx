'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { clsx } from 'clsx'

const links = [
  { href: '/movies', label: 'Movies' },
  { href: '/shows', label: 'TV Shows' },
]

export function NavLink() {
  const pathname = usePathname()

  return (
    <nav className="flex gap-1">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={clsx(
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            pathname.startsWith(href)
              ? 'bg-white text-black'
              : 'text-zinc-400 hover:text-white',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
