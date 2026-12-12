'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const FACTORS = [1, 0.8, 0.65, 0.5]
const WARM_UP_SECONDS = 3
const SETTLE_SECONDS = 1
const WINDOW_SECONDS = 2
const SLOW_FRAME_MS = 36
const LONGEST_NORMAL_FRAME_SECONDS = 0.5

export default function AdaptiveResolution({ onChange }: { onChange: (dpr: number) => void }) {
  const level = useRef(0)
  const base = useRef(0)
  const quiet = useRef(WARM_UP_SECONDS)
  const elapsed = useRef(0)
  const frames = useRef(0)

  useFrame((state, delta) => {
    if (base.current === 0) {
      base.current = state.viewport.dpr
      document.body.dataset.renderScale = base.current.toFixed(2)
    }

    if (delta > LONGEST_NORMAL_FRAME_SECONDS) {
      elapsed.current = 0
      frames.current = 0
      return
    }

    if (quiet.current > 0) {
      quiet.current -= delta
      return
    }

    elapsed.current += delta
    frames.current += 1
    if (elapsed.current < WINDOW_SECONDS) return

    const averageMs = (elapsed.current / frames.current) * 1000
    elapsed.current = 0
    frames.current = 0

    if (averageMs <= SLOW_FRAME_MS || level.current >= FACTORS.length - 1) return

    level.current += 1
    const next = Math.round(base.current * FACTORS[level.current] * 100) / 100

    document.body.dataset.renderScale = next.toFixed(2)
    quiet.current = SETTLE_SECONDS
    onChange(next)
  })

  return null
}
