'use client'
import { AnimatedBackground } from '@/components/ui/animated-background'
import { TextLoop } from '@/components/ui/text-loop'
import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

const THEMES_OPTIONS = [
  {
    label: '浅色主题',
    id: 'light',
    icon: <SunIcon className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: '深色主题',
    id: 'dark',
    icon: <MoonIcon className="h-4 w-4" aria-hidden="true" />,
  },
  {
    label: '跟随系统',
    id: 'system',
    icon: <MonitorIcon className="h-4 w-4" aria-hidden="true" />,
  },
]

function ThemeSwitch() {
  const [mounted, setMounted] = useState(false)
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <div
      role="radiogroup"
      aria-label="主题切换"
      className="inline-flex items-center"
    >
      <AnimatedBackground
        className="pointer-events-none rounded-lg bg-surface-elevated"
        defaultValue={theme}
        transition={{
          type: 'spring',
          bounce: 0,
          duration: 0.2,
        }}
        enableHover={false}
        onValueChange={(id) => {
          if (id) setTheme(id)
        }}
      >
        {THEMES_OPTIONS.map((option) => {
          const isChecked = theme === option.id
          return (
            <button
              key={option.id}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-fg-muted transition-colors duration-100 focus-visible:outline-2 data-[checked=true]:text-fg-primary"
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={option.label}
              data-id={option.id}
            >
              {option.icon}
            </button>
          )
        })}
      </AnimatedBackground>
    </div>
  )
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border-subtle px-0 py-4">
      <div className="flex items-center justify-between">
        <a
          href="https://github.com/sshuai001"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-fg-muted transition-colors hover:text-fg-primary"
        >
          <TextLoop className="text-xs text-fg-muted">
            <span>© 2026 邵帅.</span>
            <span>软件工程师</span>
          </TextLoop>
        </a>
        <div className="text-xs text-fg-muted">
          <ThemeSwitch />
        </div>
      </div>
    </footer>
  )
}
