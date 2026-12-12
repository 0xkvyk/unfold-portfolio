'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { MeshBuilder } from '../hallstatt/meshBuilder'

function buildPlane() {
  const b = new MeshBuilder()
  const white = new THREE.Color('#FFFFFF')
  const shade = new THREE.Color('#E9E4D8')
  const gold = new THREE.Color('#C9A267')

  const nose: [number, number, number] = [0, -0.02, 0.8]
  const left: [number, number, number] = [-0.55, 0.1, -0.5]
  const right: [number, number, number] = [0.55, 0.1, -0.5]
  const keelTail: [number, number, number] = [0, -0.12, -0.5]
  const keelLow: [number, number, number] = [0, -0.3, -0.5]

  b.tri(nose, left, keelTail, white)
  b.tri(nose, keelTail, right, shade)
  b.tri(nose, keelLow, keelTail, gold)

  return b.build()
}

export default function PaperPlane() {
  const geometry = useMemo(() => buildPlane(), [])

  return (
    <mesh geometry={geometry}>
      <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
    </mesh>
  )
}
