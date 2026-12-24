'use client'
import { TextEffect } from '@/components/ui/text-effect'
import Link from 'next/link'

export function Header() {
  return (
    <header className="mb-8 flex items-center justify-between">
      <div>
        <Link
          href="/"
          className="text-[1.625rem] leading-tight font-medium text-balance text-fg-primary"
        >
          邵帅
        </Link>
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
