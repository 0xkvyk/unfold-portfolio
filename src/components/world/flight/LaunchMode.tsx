'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import PaperPlane from './PaperPlane'
import { getBridge, live, patchBridge, resetBridge, takeCommands } from './flightBridge'
import {
  cameraGoal,
  createMachine,
  framePose,
  OVERVIEW,
  progressOf,
  smoothAngles,
  stepMachine,
} from './launchMachine'

export default function LaunchMode() {
  const plane = useRef<THREE.Group>(null)
  const machine = useRef(createMachine())
  const eye = useRef<THREE.Vector3 | null>(null)
  const focus = useRef<THREE.Vector3 | null>(null)

  useEffect(() => {
    resetBridge()
    return () => resetBridge()
  }, [])

  useFrame((state, delta) => {
    const m = machine.current
    const ui = getBridge()
    const outcome = stepMachine(m, delta, takeCommands(), ui.target)

    live.pull = m.pull
    live.fold = m.fold

    if (outcome === 'landed') {
      patchBridge({ phase: 'landed', openId: ui.target, menuOpen: false, progress: 1 })
    } else if (getBridge().phase !== m.mode) {
      patchBridge({ phase: m.mode, progress: m.mode === 'ready' ? 0 : getBridge().progress })
    }

    if (m.mode === 'flying') patchBridge({ progress: Math.round(progressOf(m) * 50) / 50 })

    const frame = smoothAngles(m, framePose(m), delta)
    const body = plane.current
    if (body) {
      body.position.set(frame.x, frame.y, frame.z)
      body.rotation.set(-frame.pitch, frame.yaw, frame.roll, 'YXZ')
    }

    const camera = state.camera as THREE.PerspectiveCamera
    const goal = cameraGoal(m, frame)

    if (!eye.current || !focus.current) {
      camera.fov = 50
      camera.updateProjectionMatrix()
      eye.current = new THREE.Vector3(OVERVIEW.pos.x, OVERVIEW.pos.y, OVERVIEW.pos.z)
      focus.current = new THREE.Vector3(OVERVIEW.look.x, OVERVIEW.look.y, OVERVIEW.look.z)
    }

    const k = 1 - Math.exp(-goal.rate * Math.min(delta, 0.05))
    eye.current.x += (goal.view.pos.x - eye.current.x) * k
    eye.current.y += (goal.view.pos.y - eye.current.y) * k
    eye.current.z += (goal.view.pos.z - eye.current.z) * k
    focus.current.x += (goal.view.look.x - focus.current.x) * k
    focus.current.y += (goal.view.look.y - focus.current.y) * k
    focus.current.z += (goal.view.look.z - focus.current.z) * k

    camera.position.copy(eye.current)
    camera.lookAt(focus.current)
  })

  return (
    <group ref={plane}>
      <PaperPlane />
    </group>
  )
}
