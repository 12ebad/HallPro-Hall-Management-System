'use client'

import { useEffect, useRef } from 'react'

export default function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef(value)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const from = previous.current
    previous.current = value

    if (
      from === value ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.visibilityState !== 'visible'
    ) {
      el.textContent = String(value)
      return
    }

    let raf = 0
    const start = performance.now()
    const duration = 550
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      el.textContent = String(Math.round(from + (value - from) * eased))
      if (progress < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        el.textContent = String(value)
      }
    }
    raf = requestAnimationFrame(tick)
    const fallback = window.setTimeout(() => {
      el.textContent = String(value)
    }, duration + 150)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(fallback)
    }
  }, [value])

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  )
}
