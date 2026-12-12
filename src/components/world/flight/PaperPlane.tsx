'use client'

import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import PaperMaterial from '../PaperMaterial'
import { MeshBuilder, type Point } from '../hallstatt/meshBuilder'
import { live } from './flightBridge'

const SCALE = 1.3
const DIHEDRAL = 0.42

const NOSE: Point = [0, 0, 0.8]

function buildWing(side: 1 | -1) {
  const b = new MeshBuilder()
  const color = new THREE.Color(side === 1 ? '#E9E4D8' : '#FFFFFF')
  b.tri(NOSE, [side * 0.55, 0, -0.5], [0, 0, -0.5], color)
  return b.build()
}

function buildFin() {
  const b = new MeshBuilder()
  b.tri(NOSE, [0, 0, -0.5], [0, -0.3, -0.5], new THREE.Color('#C9A267'))
  return b.build()
}

export default function PaperPlane() {
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const fin = useRef<THREE.Group>(null)
  const geometry = useMemo(() => ({ left: buildWing(-1), right: buildWing(1), fin: buildFin() }), [])

  useFrame(() => {
    const fold = live.fold
    if (left.current) left.current.rotation.z = DIHEDRAL * fold
    if (right.current) right.current.rotation.z = -DIHEDRAL * fold
    if (fin.current) fin.current.scale.y = Math.max(0.001, fold)
  })

  return (
    <group scale={SCALE}>
      <group ref={left}>
        <mesh geometry={geometry.left}>
          <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={right}>
        <mesh geometry={geometry.right}>
          <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={fin}>
        <mesh geometry={geometry.fin}>
          <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  )
}
