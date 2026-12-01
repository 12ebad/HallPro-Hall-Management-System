'use client'

import { useEffect, useRef } from 'react'

export default function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(value)
      return
    }

    let active = true
    let tween: { kill: () => void } | undefined
    el.textContent = '0'

    void (async () => {
      const { gsap } = await import('gsap')
      if (!active || !ref.current) {
        if (el) el.textContent = String(value)
        return
      }
      const counter = { v: 0 }
      tween = gsap.to(counter, {
        v: value,
        duration: 1.1,
        ease: 'power2.out',
        onUpdate() {
          el.textContent = String(Math.round(counter.v))
        },
      })
    })()

    return () => {
      active = false
      tween?.kill()
    }
  }, [value])

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  )
}
