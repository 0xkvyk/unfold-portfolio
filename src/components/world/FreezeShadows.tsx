'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const FRAMES_BEFORE_FREEZE = 3

export default function FreezeShadows() {
  const frames = useRef(0)

  useFrame((state) => {
    if (frames.current >= FRAMES_BEFORE_FREEZE) return

    frames.current += 1

    if (frames.current === FRAMES_BEFORE_FREEZE) {
      state.gl.shadowMap.autoUpdate = false
    }
  })

  return null
}
