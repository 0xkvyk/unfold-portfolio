'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import PaperMaterial from '../PaperMaterial'
import { MeshBuilder } from '../hallstatt/meshBuilder'
import { live } from './flightBridge'
import { PULL_DISTANCE } from './launchMachine'
import { CLIFF, LAUNCH } from './zones'

const FLOOR = -0.9
const LAYER = 0.6
const CAP = 0.12
const POST_X = 0.95
const POST_Z = LAUNCH.z - 0.55
const POST_TOP = CLIFF.top + 1.25

function buildCliff() {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  const tones = [c('#EFE8D8'), c('#E7DECB')]
  const solidTop = CLIFF.top - CAP

  for (let k = 0; FLOOR + k * LAYER < solidTop; k++) {
    const lo = FLOOR + k * LAYER
    const hi = Math.min(lo + LAYER, solidTop)
    const inset = 0.25 * (0.5 + 0.5 * Math.sin(k * 2.1 + 1))
    b.box(
      CLIFF.x0 + 0.25 * (0.5 + 0.5 * Math.sin(k * 1.7)),
      lo,
      CLIFF.z0 + inset,
      CLIFF.x1 - 0.25 * (0.5 + 0.5 * Math.cos(k * 1.3)),
      hi,
      CLIFF.z1,
      tones[k % 2]
    )
  }

  b.box(CLIFF.x0, solidTop, CLIFF.z0, CLIFF.x1, CLIFF.top, CLIFF.z1, c('#A8B99A'), c('#B5C4A7'))
  b.box(LAUNCH.x - 0.75, CLIFF.top, LAUNCH.z - 1.1, LAUNCH.x + 0.75, CLIFF.top + 0.02, LAUNCH.z + 1.3, c('#F4EBD8'))
  b.box(LAUNCH.x - 0.75, CLIFF.top, LAUNCH.z - 1.1, LAUNCH.x + 0.75, CLIFF.top + 0.025, LAUNCH.z - 1.02, c('#C9A267'))

  for (const side of [-1, 1]) {
    const x = LAUNCH.x + side * POST_X
    b.box(x - 0.04, CLIFF.top, POST_Z - 0.04, x + 0.04, POST_TOP, POST_Z + 0.04, c('#8B7058'))
  }

  return b.build()
}

function ease(t: number) {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

function place(mesh: THREE.Mesh | null, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  if (!mesh) return
  mesh.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
  mesh.lookAt(bx, by, bz)
  mesh.scale.set(1, 1, Math.hypot(bx - ax, by - ay, bz - az))
}

export default function Launchpad() {
  const geometry = useMemo(() => buildCliff(), [])
  const bandLeft = useRef<THREE.Mesh>(null)
  const bandRight = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const tailZ = LAUNCH.z + PULL_DISTANCE * ease(live.pull) + 0.6
    const tailY = LAUNCH.y - 0.05

    place(bandLeft.current, LAUNCH.x - POST_X, POST_TOP - 0.05, POST_Z, LAUNCH.x, tailY, tailZ)
    place(bandRight.current, LAUNCH.x + POST_X, POST_TOP - 0.05, POST_Z, LAUNCH.x, tailY, tailZ)
  })

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <PaperMaterial vertexColors roughness={1} metalness={0} flatShading />
      </mesh>

      <mesh ref={bandLeft}>
        <boxGeometry args={[0.035, 0.035, 1]} />
        <PaperMaterial color="#C9A267" />
      </mesh>
      <mesh ref={bandRight}>
        <boxGeometry args={[0.035, 0.035, 1]} />
        <PaperMaterial color="#C9A267" />
      </mesh>
    </group>
  )
}
