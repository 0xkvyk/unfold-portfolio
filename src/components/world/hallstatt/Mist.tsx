'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { useFrame } from '@react-three/fiber'
import { coast } from './HallstattLandscape'
import { MeshBuilder, type Point } from './meshBuilder'

const PAPER_WHITE = '#FFFFFF'
const OUTLINE_POINTS = 22

type Cloud = {
  x: number
  depth: number
  y: number
  width: number
  seed: number
  drift: number
}

export const CLOUDS: Cloud[] = [
  { x: -12, depth: 14.0, y: 11.6, width: 4.8, seed: 1.2, drift: 1.0 },
  { x: -1, depth: 14.5, y: 13.4, width: 5.4, seed: 2.9, drift: 1.4 },
  { x: 9, depth: 13.5, y: 11.2, width: 4.4, seed: 4.4, drift: 0.9 },
  { x: -18, depth: 12.5, y: 10.8, width: 3.2, seed: 5.7, drift: 0.7 },
  { x: 17, depth: 14.5, y: 12.2, width: 3.6, seed: 7.1, drift: 1.1 },
]

export function cloudOutline(c: Cloud) {
  const cz = coast(c.x) - c.depth
  const points: [number, number][] = []

  for (let i = 0; i < OUTLINE_POINTS; i++) {
    const a = (i / OUTLINE_POINTS) * Math.PI * 2
    const lump = 1 + 0.22 * Math.sin(a * 3 + c.seed) + 0.12 * Math.sin(a * 5 + c.seed * 1.7)
    points.push([c.x + Math.cos(a) * c.width * lump, cz + Math.sin(a) * c.width * 0.42 * lump])
  }

  return { cz, points }
}

function buildCloud(c: Cloud) {
  const b = new MeshBuilder()
  const white = new THREE.Color(PAPER_WHITE)
  const { cz, points } = cloudOutline(c)

  const layers = [
    { scale: 1.0, lift: 0.0 },
    { scale: 0.74, lift: 0.14 },
    { scale: 0.48, lift: 0.28 },
  ]

  for (const layer of layers) {
    const y = c.y + layer.lift
    const centre: Point = [c.x, y, cz]

    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      const q = points[(i + 1) % points.length]
      const a: Point = [c.x + (p[0] - c.x) * layer.scale, y, cz + (p[1] - cz) * layer.scale]
      const d: Point = [c.x + (q[0] - c.x) * layer.scale, y, cz + (q[1] - cz) * layer.scale]
      b.tri(centre, d, a, white)
    }
  }

  return b.build()
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function Mist() {
  const geometries = useMemo(() => CLOUDS.map((c) => buildCloud(c)), [])
  const groups = useRef<(THREE.Group | null)[]>([])
  const still = useMemo(() => reducedMotion(), [])

  useFrame((state) => {
    if (still) return
    const t = state.clock.getElapsedTime()

    CLOUDS.forEach((c, i) => {
      const g = groups.current[i]
      if (g) g.position.x = Math.sin(t * 0.08 + c.seed) * c.drift
    })
  })

  return (
    <group>
      {CLOUDS.map((c, i) => (
        <group
          key={i}
          ref={(el: THREE.Group | null) => {
            groups.current[i] = el
          }}
        >
          <mesh geometry={geometries[i]} renderOrder={2}>
            <PaperMaterial
              color={PAPER_WHITE}
              transparent
              opacity={0.55}
              depthWrite={false}
              roughness={1}
              metalness={0}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
