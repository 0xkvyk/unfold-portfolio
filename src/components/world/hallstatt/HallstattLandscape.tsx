'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { MeshBuilder, type Point } from './meshBuilder'

const X_MIN = -24
const X_MAX = 24
const Z_MIN = -22
const Z_MAX = 22
const WATER_TOP = 0.02
const LAKE_FLOOR = -0.5
const BASE_BOTTOM = -0.9
const COLUMNS = 80
const ROWS = 76
const LAYER = 0.6
const LINE = 0.05
const EPS = 1e-5

const COLORS = {
  lake: '#79B9BA',
  shore: '#D9CDB8',
  meadow: '#A8B99A',
  forest: '#77966D',
  rock: '#84949B',
  snow: '#F4F5F0',
  edge: '#EFE8D8',
  edgeAlt: '#E7DECB',
  edgeLine: '#CDC2AA',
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
  const columns = COLUMNS
  const rows = ROWS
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

function addStrip(
  b: MeshBuilder,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h0: number,
  h1: number,
  lo: number,
  hi: number,
  color: THREE.Color,
  flip: boolean
) {
  const cuts = [0, 1]
  for (const level of [lo, hi]) {
    if ((h0 - level) * (h1 - level) < 0) cuts.push((level - h0) / (h1 - h0))
  }
  cuts.sort((p, q) => p - q)

  for (let i = 0; i < cuts.length - 1; i++) {
    const ta = cuts[i]
    const tb = cuts[i + 1]

    let xa = x0 + (x1 - x0) * ta
    let za = z0 + (z1 - z0) * ta
    let xb = x0 + (x1 - x0) * tb
    let zb = z0 + (z1 - z0) * tb
    let topA = Math.min(hi, Math.max(lo, h0 + (h1 - h0) * ta))
    let topB = Math.min(hi, Math.max(lo, h0 + (h1 - h0) * tb))

    if (topA - lo < EPS && topB - lo < EPS) continue

    if (flip) {
      ;[xa, xb] = [xb, xa]
      ;[za, zb] = [zb, za]
      ;[topA, topB] = [topB, topA]
    }

    const A: Point = [xa, lo, za]
    const B: Point = [xb, lo, zb]
    const C: Point = [xb, topB, zb]
    const D: Point = [xa, topA, za]

    if (topA - lo < EPS) b.tri(A, B, C, color)
    else if (topB - lo < EPS) b.tri(A, B, D, color)
    else b.quad(A, B, C, D, color)
  }
}

function buildSkirt() {
  const b = new MeshBuilder()
  const paper = [new THREE.Color(COLORS.edge), new THREE.Color(COLORS.edgeAlt)]
  const line = new THREE.Color(COLORS.edgeLine)

  const edges: { from: [number, number]; to: [number, number]; steps: number; flip: boolean }[] = [
    { from: [X_MIN, Z_MAX], to: [X_MAX, Z_MAX], steps: COLUMNS, flip: false },
    { from: [X_MIN, Z_MIN], to: [X_MAX, Z_MIN], steps: COLUMNS, flip: true },
    { from: [X_MIN, Z_MIN], to: [X_MIN, Z_MAX], steps: ROWS, flip: false },
    { from: [X_MAX, Z_MIN], to: [X_MAX, Z_MAX], steps: ROWS, flip: true },
  ]

  for (const edge of edges) {
    const points: { x: number; z: number; h: number }[] = []

    for (let i = 0; i <= edge.steps; i++) {
      const t = i / edge.steps
      const x = edge.from[0] + (edge.to[0] - edge.from[0]) * t
      const z = edge.from[1] + (edge.to[1] - edge.from[1]) * t
      points.push({ x, z, h: heightAt(x, z) })
    }

    const top = Math.max(...points.map((p) => p.h))

    for (let k = 0; BASE_BOTTOM + k * LAYER < top; k++) {
      const lo = BASE_BOTTOM + k * LAYER
      const hi = lo + LAYER
      const tone = paper[k % 2].clone().multiplyScalar(0.985 + 0.03 * hash(k * 3.1))

      for (let i = 0; i < points.length - 1; i++) {
        const p = points[i]
        const q = points[i + 1]
        if (Math.max(p.h, q.h) <= lo) continue

        addStrip(b, p.x, p.z, q.x, q.z, p.h, q.h, lo, lo + LINE, line, edge.flip)
        addStrip(b, p.x, p.z, q.x, q.z, p.h, q.h, lo + LINE, hi, tone, edge.flip)
      }
    }
  }

  return b.build()
}

export default function HallstattLandscape() {
  const terrain = useMemo(() => buildTerrain(), [])
  const skirt = useMemo(() => buildSkirt(), [])

  return (
    <group>
      <mesh geometry={terrain} castShadow receiveShadow>
        <PaperMaterial vertexColors flatShading roughness={1} metalness={0} />
      </mesh>

      <mesh geometry={skirt} receiveShadow>
        <PaperMaterial vertexColors flatShading roughness={1} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[X_MAX - X_MIN - 0.04, WATER_TOP - LAKE_FLOOR + 0.02, Z_MAX - Z_MIN - 0.04]} />
        <PaperMaterial color={COLORS.lake} roughness={0.85} metalness={0} />
      </mesh>
    </group>
  )
}
