'use client'

import { useEffect, useRef } from 'react'

export default function FpsMeter() {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    if (!new URLSearchParams(window.location.search).has('fps')) return

    el.style.display = 'block'

    let frames = 0
    let worst = 0
    let windowStart = performance.now()
    let previous = windowStart
    let id = 0

    const tick = (now: number) => {
      frames++
      worst = Math.max(worst, now - previous)
      previous = now

      const elapsed = now - windowStart
      if (elapsed >= 1000) {
        const fps = (frames * 1000) / elapsed
        el.textContent =
          `${fps.toFixed(0)} FPS | avg ${(elapsed / frames).toFixed(1)} ms | ` +
          `worst ${worst.toFixed(0)} ms | scale ${document.body.dataset.renderScale ?? window.devicePixelRatio} | ` +
          `${window.innerWidth}x${window.innerHeight}`
        frames = 0
        worst = 0
        windowStart = now
      }

      id = requestAnimationFrame(tick)
    }

    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div
      ref={box}
      aria-hidden="true"
      style={{
        display: 'none',
        position: 'fixed',
        left: 12,
        bottom: 12,
        zIndex: 10,
        padding: '6px 10px',
        borderRadius: 6,
        background: 'rgba(37, 61, 88, 0.85)',
        color: '#fff',
        font: '12px/1.4 ui-monospace, monospace',
        pointerEvents: 'none',
      }}
    />
  )
}
