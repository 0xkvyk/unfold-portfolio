'use client'

import { useMemo } from 'react'
import * as THREE from 'three'

const X_MIN = -24
const X_MAX = 24
const Z_MIN = -22
const Z_MAX = 22
const WATER_TOP = 0.02
const LAKE_FLOOR = -0.5
const BASE_BOTTOM = -0.9

const COLORS = {
  lake: '#79B9BA',
  shore: '#D9CDB8',
  meadow: '#A8B99A',
  forest: '#77966D',
  rock: '#84949B',
  snow: '#F4F5F0',
  edge: '#EFE8D8',
}

export function coast(x: number) {
  return -2.5 + 1.1 * Math.sin(x * 0.17) + 0.45 * Math.sin(x * 0.43)
}

function smooth(t: number) {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

function ridge(x: number) {
  return 13 + 4.5 * Math.sin(x * 0.22 + 1) + 3 * Math.sin(x * 0.57)
}

export function heightAt(x: number, z: number) {
  const d = coast(x) - z

  if (d <= 0) return Math.max(LAKE_FLOOR, d * 0.35)

  const near = Math.min(d, 9)
  const village =
    0.12 * near +
    0.02 * near * near +
    0.1 * Math.sin(x * 1.3 + z * 0.9) * Math.min(1, d / 2)

  const climb = d - 9
  if (climb <= 0) return village

  const facet = 0.8 + 0.2 * Math.sin(x * 0.9 + z * 0.7) * Math.sin(x * 0.35 - z * 0.8)
  return village + ridge(x) * smooth(climb / 9) * facet
}

function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

function buildTerrain() {
  const columns = 80
  const rows = 76
  const vertices: number[] = []
  const indices: number[] = []

  for (let j = 0; j <= rows; j++) {
    const z = Z_MIN + ((Z_MAX - Z_MIN) * j) / rows
    for (let i = 0; i <= columns; i++) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / columns
      vertices.push(x, heightAt(x, z), z)
    }
  }

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i
      const b = a + 1
      const c = a + columns + 1
      const d = c + 1
      indices.push(a, c, b)
      indices.push(b, c, d)
    }
  }

  const indexed = new THREE.BufferGeometry()
  indexed.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  indexed.setIndex(indices)

  const geometry = indexed.toNonIndexed()
  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count * 3)

  const shore = new THREE.Color(COLORS.shore)
  const meadow = new THREE.Color(COLORS.meadow)
  const forest = new THREE.Color(COLORS.forest)
  const rock = new THREE.Color(COLORS.rock)
  const snow = new THREE.Color(COLORS.snow)

  for (let f = 0; f < position.count; f += 3) {
    const y = (position.getY(f) + position.getY(f + 1) + position.getY(f + 2)) / 3

    const base = y < 0.25 ? shore : y < 3.4 ? meadow : y < 7.5 ? forest : y < 13.5 ? rock : snow
    const tone = 0.95 + 0.08 * hash(f)

    for (let k = 0; k < 3; k++) {
      const o = (f + k) * 3
      colors[o] = Math.min(1, base.r * tone)
      colors[o + 1] = Math.min(1, base.g * tone)
      colors[o + 2] = Math.min(1, base.b * tone)
    }
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function buildSkirt() {
  const n = 80
  const edges: [number, number][][] = [[], [], [], []]

  for (let i = 0; i <= n; i++) {
    const x = X_MIN + ((X_MAX - X_MIN) * i) / n
    const z = Z_MIN + ((Z_MAX - Z_MIN) * i) / n
    edges[0].push([x, Z_MAX])
    edges[1].push([x, Z_MIN])
    edges[2].push([X_MIN, z])
    edges[3].push([X_MAX, z])
  }

  const vertices: number[] = []
  const indices: number[] = []

  edges.forEach((points) => {
    const start = vertices.length / 3
    points.forEach(([x, z]) => {
      vertices.push(x, heightAt(x, z), z)
      vertices.push(x, BASE_BOTTOM, z)
    })
    for (let k = 0; k < points.length - 1; k++) {
      const a = start + k * 2
      indices.push(a, a + 1, a + 2)
      indices.push(a + 1, a + 3, a + 2)
    }
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export default function HallstattLandscape() {
  const terrain = useMemo(() => buildTerrain(), [])
  const skirt = useMemo(() => buildSkirt(), [])

  return (
    <group>
      <mesh geometry={terrain} castShadow receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} metalness={0} />
      </mesh>

      <mesh geometry={skirt} receiveShadow>
        <meshStandardMaterial color={COLORS.edge} roughness={1} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[X_MAX - X_MIN - 0.04, WATER_TOP - LAKE_FLOOR + 0.02, Z_MAX - Z_MIN - 0.04]} />
        <meshStandardMaterial color={COLORS.lake} roughness={0.85} metalness={0} />
      </mesh>
    </group>
  )
}
