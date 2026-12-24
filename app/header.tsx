'use client'
import { TextEffect } from '@/components/ui/text-effect'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Header() {
  const pathname = usePathname()
  const isHome = pathname === '/'

  return (
    <header className="mb-8 flex items-center justify-between">
      <div>
        {isHome ? (
          <h1 className="text-[1.625rem] leading-tight font-medium text-balance text-fg-primary">
            <Link href="/" className="text-inherit">
              邵帅
            </Link>
          </h1>
        ) : (
          <Link
            href="/"
            className="text-[1.625rem] leading-tight font-medium text-balance text-fg-primary"
          >
            邵帅
          </Link>
        )}
        <TextEffect
          as="p"
          preset="fade"
          per="char"
          className="text-fg-muted"
          delay={0.5}
        >
          软件工程师
        </TextEffect>
      </div>
    </header>
  )
}
