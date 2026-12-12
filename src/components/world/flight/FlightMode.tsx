'use client'

import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import PaperPlane from './PaperPlane'
import { createFlightWorld } from './colliders'
import { createFlight, stepFlight } from './flightModel'

type Keys = { left: boolean; right: boolean; up: boolean; down: boolean }

const KEY_MAP: Record<string, keyof Keys> = {
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
}

const CHASE_DISTANCE = 4.5
const CHASE_HEIGHT = 1.8

export default function FlightMode() {
  const plane = useRef<THREE.Group>(null)
  const flight = useRef(createFlight())
  const keys = useRef<Keys>({ left: false, right: false, up: false, down: false })
  const placed = useRef(false)
  const clock = useRef(0)
  const world = useMemo(() => createFlightWorld(), [])

  useEffect(() => {
    const current = keys.current

    const press = (event: KeyboardEvent, value: boolean) => {
      const key = KEY_MAP[event.key.toLowerCase()]
      if (!key) return
      event.preventDefault()
      current[key] = value
    }

    const onDown = (event: KeyboardEvent) => press(event, true)
    const onUp = (event: KeyboardEvent) => press(event, false)
    const release = () => {
      current.left = false
      current.right = false
      current.up = false
      current.down = false
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', release)

    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', release)
    }
  }, [])

  useFrame((state, delta) => {
    const s = flight.current
    const k = keys.current
    clock.current += delta

    stepFlight(
      s,
      { turn: (k.right ? 1 : 0) - (k.left ? 1 : 0), lift: (k.up ? 1 : 0) - (k.down ? 1 : 0) },
      delta,
      world
    )

    const body = plane.current
    if (body) {
      const f = s.flutter
      const wobble = Math.sin(clock.current * 15) * 0.5 * f * f
      const dip = Math.sin(clock.current * 11 + 1) * 0.15 * f
      body.position.set(s.x, s.y, s.z)
      body.rotation.set(-s.pitch + dip, s.yaw, s.roll + wobble, 'YXZ')
    }

    const camera = state.camera as THREE.PerspectiveCamera
    const forwardX = Math.sin(s.yaw)
    const forwardZ = Math.cos(s.yaw)

    const wantedX = s.x - forwardX * CHASE_DISTANCE
    const wantedZ = s.z - forwardZ * CHASE_DISTANCE
    const wantedY = Math.max(s.y + CHASE_HEIGHT, Math.max(world.groundAt(wantedX, wantedZ), 0.02) + 0.8)

    if (!placed.current) {
      placed.current = true
      camera.fov = 50
      camera.updateProjectionMatrix()
      camera.position.set(wantedX, wantedY, wantedZ)
    } else {
      const follow = 1 - Math.exp(-4 * Math.min(delta, 0.05))
      camera.position.x += (wantedX - camera.position.x) * follow
      camera.position.y += (wantedY - camera.position.y) * follow
      camera.position.z += (wantedZ - camera.position.z) * follow
    }

    camera.position.y += Math.sin(clock.current * 55) * 0.06 * s.flutter * s.flutter * s.flutter
    camera.lookAt(s.x + forwardX * 3, s.y + 0.2, s.z + forwardZ * 3)
  })

  return (
    <group ref={plane}>
      <PaperPlane />
    </group>
  )
}
