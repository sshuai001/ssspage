'use client'
import { ScrollProgress } from '@/components/ui/scroll-progress'
import { useEffect, useRef, useState } from 'react'

function CopyButton() {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    const currentUrl = typeof window !== 'undefined' ? window.location.href : ''
    try {
      await navigator.clipboard.writeText(currentUrl)
    } catch {
      const input = document.createElement('input')
      input.value = currentUrl
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
    }
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setCopied(false)
    }, 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className="font-base flex cursor-pointer items-center gap-1 text-center text-sm text-fg-muted transition-colors hover:text-fg-primary"
      type="button"
      aria-live="polite"
    >
      <span>{copied ? '已复制链接' : '复制链接'}</span>
    </button>
  )
}

export default function LayoutBlogPost({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <div className="pointer-events-none fixed left-0 top-0 z-10 h-12 w-full bg-surface to-transparent backdrop-blur-xl [-webkit-mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <ScrollProgress
        className="fixed top-0 z-20 h-0.5 bg-border-strong"
        springOptions={{
          bounce: 0,
        }}
      />

      <div className="absolute right-4 top-24">
        <CopyButton />
      </div>
      <main className="prose prose-zinc mt-24 pb-20 prose-h4:prose-base dark:prose-invert prose-h1:text-[1.75rem] prose-h1:leading-tight prose-h1:font-medium prose-h1:text-balance prose-h2:mt-12 prose-h2:scroll-m-20 prose-h2:text-xl prose-h2:font-medium prose-h2:text-balance prose-h3:text-base prose-h3:font-medium prose-h3:text-balance prose-h4:font-medium prose-h5:text-base prose-h5:font-medium prose-h6:text-base prose-h6:font-medium prose-p:text-pretty prose-strong:font-medium">
        {children}
      </main>
    </>
  )
}
