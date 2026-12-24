'use client'

import React, { useEffect, useRef } from 'react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type SpringOptions,
} from 'motion/react'

const SPRING_CONFIG = { stiffness: 26.7, damping: 4.1, mass: 0.2 }

export type MagneticProps = {
  children: React.ReactNode
  intensity?: number
  range?: number
  actionArea?: 'self' | 'parent' | 'global'
  springOptions?: SpringOptions
}

function isFinePointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: fine)').matches
}

export function Magnetic({
  children,
  intensity = 0.6,
  range = 100,
  actionArea = 'self',
  springOptions = SPRING_CONFIG,
}: MagneticProps) {
  const prefersReducedMotion = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const rectRef = useRef<DOMRect | null>(null)

  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const springX = useSpring(x, springOptions)
  const springY = useSpring(y, springOptions)

  const updateOffset = (clientX: number, clientY: number) => {
    const rect = rectRef.current
    if (!rect) return

    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const distanceX = clientX - centerX
    const distanceY = clientY - centerY
    const absoluteDistance = Math.hypot(distanceX, distanceY)

    if (absoluteDistance <= range) {
      const scale = 1 - absoluteDistance / range
      x.set(distanceX * intensity * scale)
      y.set(distanceY * intensity * scale)
    } else {
      x.set(0)
      y.set(0)
    }
  }

  const resetOffset = () => {
    rectRef.current = null
    x.set(0)
    y.set(0)
  }

  useEffect(() => {
    if (prefersReducedMotion || actionArea === 'self' || !isFinePointer()) {
      return
    }

    if (actionArea === 'parent') {
      const parent = ref.current?.parentElement
      if (!parent) return

      const handleParentMove = (event: PointerEvent) => {
        if (!rectRef.current && ref.current) {
          rectRef.current = ref.current.getBoundingClientRect()
        }
        const rect = rectRef.current
        if (!rect) return
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const distanceX = event.clientX - centerX
        const distanceY = event.clientY - centerY
        const absoluteDistance = Math.hypot(distanceX, distanceY)

        if (absoluteDistance <= range) {
          const scale = 1 - absoluteDistance / range
          x.set(distanceX * intensity * scale)
          y.set(distanceY * intensity * scale)
        } else {
          x.set(0)
          y.set(0)
        }
      }

      const handleParentEnter = () => {
        if (ref.current) {
          rectRef.current = ref.current.getBoundingClientRect()
        }
        parent.addEventListener('pointermove', handleParentMove)
      }

      const handleParentLeave = () => {
        parent.removeEventListener('pointermove', handleParentMove)
        rectRef.current = null
        x.set(0)
        y.set(0)
      }

      parent.addEventListener('pointerenter', handleParentEnter)
      parent.addEventListener('pointerleave', handleParentLeave)

      return () => {
        parent.removeEventListener('pointerenter', handleParentEnter)
        parent.removeEventListener('pointerleave', handleParentLeave)
        parent.removeEventListener('pointermove', handleParentMove)
      }
    }

    if (actionArea === 'global') {
      const handleGlobalMove = (event: PointerEvent) => {
        if (!ref.current) return
        const rect = ref.current.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        const distanceX = event.clientX - centerX
        const distanceY = event.clientY - centerY
        const absoluteDistance = Math.hypot(distanceX, distanceY)

        if (absoluteDistance <= range) {
          const scale = 1 - absoluteDistance / range
          x.set(distanceX * intensity * scale)
          y.set(distanceY * intensity * scale)
        } else {
          x.set(0)
          y.set(0)
        }
      }

      document.addEventListener('pointermove', handleGlobalMove)
      return () => {
        document.removeEventListener('pointermove', handleGlobalMove)
      }
    }
  }, [actionArea, intensity, prefersReducedMotion, range, x, y])

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      actionArea !== 'self' ||
      prefersReducedMotion ||
      event.pointerType !== 'mouse' ||
      !isFinePointer()
    ) {
      return
    }
    if (ref.current) {
      rectRef.current = ref.current.getBoundingClientRect()
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      actionArea !== 'self' ||
      prefersReducedMotion ||
      event.pointerType !== 'mouse' ||
      !rectRef.current
    ) {
      return
    }
    updateOffset(event.clientX, event.clientY)
  }

  const handlePointerLeave = () => {
    if (actionArea !== 'self') return
    resetOffset()
  }

  return (
    <motion.div
      ref={ref}
      data-magnetic=""
      onPointerEnter={actionArea === 'self' ? handlePointerEnter : undefined}
      onPointerMove={actionArea === 'self' ? handlePointerMove : undefined}
      onPointerLeave={actionArea === 'self' ? handlePointerLeave : undefined}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
    >
      {children}
    </motion.div>
  )
}
