'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { coast, heightAt } from './HallstattLandscape'
import { MeshBuilder, type Point } from './meshBuilder'

export const CHURCH_X = 0

const PAINT = {
  tower: '#CBBFA6',
  towerBand: '#BDB097',
  nave: '#D9D1BF',
  plinth: '#B9AE98',
  naveRoof: '#7D6F5C',
  spire: '#5B6150',
  spireLight: '#6C7260',
  glass: '#4A5D66',
  door: '#6B4F3A',
  gold: '#C9A267',
  clock: '#F7F3E8',
  hands: '#3B3F3D',
}

const NAVE_LENGTH = 2.6
const NAVE_DEPTH = 2.0
const TOWER_SIZE = 1.0
const NAVE_EAVE = 2.0
const NAVE_RIDGE = 2.75
const TOWER_HEIGHT = 3.9
const GABLE_HEIGHT = 0.6
const SPIRE_HEIGHT = 3.0

export function churchLayout() {
  const x0 = -2.0
  const naveX1 = x0 + NAVE_LENGTH
  const towerX1 = naveX1 + TOWER_SIZE

  let shore = Infinity
  for (let x = x0; x <= towerX1; x += 0.2) shore = Math.min(shore, coast(x))

  const frontZ = shore - 0.95
  return {
    x0,
    naveX1,
    towerX1,
    frontZ,
    towerZ0: frontZ - TOWER_SIZE,
    naveZ0: frontZ - NAVE_DEPTH,
  }
}

type Frame = { o: Point; r: [number, number]; n: [number, number] }

function pt(f: Frame, u: number, v: number, off = 0): Point {
  return [f.o[0] + f.r[0] * u + f.n[0] * off, f.o[1] + v, f.o[2] + f.r[1] * u + f.n[1] * off]
}

function pointedWindow(
  b: MeshBuilder,
  f: Frame,
  u: number,
  v: number,
  w: number,
  h: number,
  color: THREE.Color,
  off = 0.012
) {
  const shoulder = v + h * 0.72
  b.quad(pt(f, u - w / 2, v, off), pt(f, u + w / 2, v, off), pt(f, u + w / 2, shoulder, off), pt(f, u - w / 2, shoulder, off), color)
  b.tri(pt(f, u - w / 2, shoulder, off), pt(f, u + w / 2, shoulder, off), pt(f, u, v + h, off), color)
}

function band(b: MeshBuilder, f: Frame, v: number, half: number, color: THREE.Color) {
  b.quad(pt(f, -half, v, 0.006), pt(f, half, v, 0.006), pt(f, half, v + 0.03, 0.006), pt(f, -half, v + 0.03, 0.006), color)
}

function clock(b: MeshBuilder, f: Frame, v: number, radius: number) {
  const gold = new THREE.Color(PAINT.gold)
  const face = new THREE.Color(PAINT.clock)
  const hands = new THREE.Color(PAINT.hands)
  const steps = 16

  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2
    const a1 = ((i + 1) / steps) * Math.PI * 2

    b.tri(pt(f, 0, v, 0.012), pt(f, Math.cos(a0) * radius, v + Math.sin(a0) * radius, 0.012), pt(f, Math.cos(a1) * radius, v + Math.sin(a1) * radius, 0.012), gold)
    b.tri(pt(f, 0, v, 0.02), pt(f, Math.cos(a0) * radius * 0.78, v + Math.sin(a0) * radius * 0.78, 0.02), pt(f, Math.cos(a1) * radius * 0.78, v + Math.sin(a1) * radius * 0.78, 0.02), face)
  }

  const w = 0.012
  b.tri(pt(f, -w, v, 0.028), pt(f, w, v, 0.028), pt(f, 0, v + radius * 0.68, 0.028), hands)
  b.tri(pt(f, 0, v - w, 0.028), pt(f, 0, v + w, 0.028), pt(f, radius * 0.5, v + radius * 0.3, 0.028), hands)
}

function buildChurch() {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  const L = churchLayout()

  const tx0 = L.naveX1
  const tx1 = L.towerX1
  const tcx = (tx0 + tx1) / 2
  const tcz = (L.towerZ0 + L.frontZ) / 2

  let low = Infinity
  let sum = 0
  let count = 0

  for (let x = L.x0 - 0.2; x <= tx1 + 0.2; x += 0.25) {
    for (let z = L.naveZ0 - 0.2; z <= L.frontZ + 0.2; z += 0.25) {
      const y = heightAt(x, z)
      low = Math.min(low, y)
      sum += y
      count++
    }
  }

  const floor = sum / count + 0.2
  const naveEave = floor + NAVE_EAVE
  const towerTop = floor + TOWER_HEIGHT

  b.box(L.x0 - 0.2, low - 0.1, L.naveZ0 - 0.2, tx1 + 0.2, floor, L.frontZ + 0.2, c(PAINT.plinth))

  b.box(L.x0, floor, L.naveZ0, L.naveX1, naveEave, L.frontZ, c(PAINT.nave))
  b.gableRoof(L.x0, L.naveX1, L.naveZ0, L.frontZ, naveEave, floor + NAVE_RIDGE, true, c(PAINT.naveRoof), c(PAINT.nave), 0.14)

  b.box(tx0, floor, L.towerZ0, tx1, towerTop, L.frontZ, c(PAINT.tower))
  b.box(tx0 - 0.05, towerTop - 0.1, L.towerZ0 - 0.05, tx1 + 0.05, towerTop, L.frontZ + 0.05, c(PAINT.towerBand))

  const tower = c(PAINT.tower)
  const towerShade = tower.clone().multiplyScalar(0.9)
  const g = towerTop + GABLE_HEIGHT

  b.tri([tx0, towerTop, L.frontZ], [tx1, towerTop, L.frontZ], [tcx, g, L.frontZ], tower)
  b.tri([tx1, towerTop, L.towerZ0], [tx0, towerTop, L.towerZ0], [tcx, g, L.towerZ0], towerShade)
  b.tri([tx1, towerTop, L.frontZ], [tx1, towerTop, L.towerZ0], [tx1, g, tcz], tower)
  b.tri([tx0, towerTop, L.towerZ0], [tx0, towerTop, L.frontZ], [tx0, g, tcz], towerShade)

  const spireBase = towerTop
  const apex = spireBase + SPIRE_HEIGHT
  const dark = c(PAINT.spire)
  const light = c(PAINT.spireLight)
  const half = TOWER_SIZE / 2
  const A: Point = [tcx - half, spireBase, L.frontZ]
  const B: Point = [tcx + half, spireBase, L.frontZ]
  const C: Point = [tcx + half, spireBase, L.towerZ0]
  const D: Point = [tcx - half, spireBase, L.towerZ0]
  const tip: Point = [tcx, apex, tcz]

  b.tri(A, B, tip, light)
  b.tri(B, C, tip, dark)
  b.tri(C, D, tip, dark)
  b.tri(D, A, tip, light)

  const gold = c(PAINT.gold)
  b.box(tcx - 0.025, apex, tcz - 0.025, tcx + 0.025, apex + 0.5, tcz + 0.025, gold)
  b.box(tcx - 0.13, apex + 0.3, tcz - 0.025, tcx + 0.13, apex + 0.35, tcz + 0.025, gold)

  const glass = c(PAINT.glass)
  const faceZ: Frame = { o: [tcx, floor, L.frontZ], r: [1, 0], n: [0, 1] }
  const faceX: Frame = { o: [tx1, floor, tcz], r: [0, -1], n: [1, 0] }

  const bands = c(PAINT.towerBand)
  for (let y = 0.5; y < TOWER_HEIGHT - 0.2; y += 0.5) {
    band(b, faceZ, y, half, bands)
    band(b, faceX, y, half, bands)
  }

  for (const f of [faceZ, faceX]) {
    for (const u of [-0.2, 0, 0.2]) {
      pointedWindow(b, f, u, TOWER_HEIGHT - 0.85, 0.1, 0.5, glass)
    }
    pointedWindow(b, f, 0, 0.9, 0.12, 0.55, glass)
    clock(b, f, TOWER_HEIGHT - 1.55, 0.21)
  }

  const naveFront: Frame = { o: [0, floor, L.frontZ], r: [1, 0], n: [0, 1] }
  for (const u of [-1.5, -0.75, 0]) {
    pointedWindow(b, naveFront, u, 0.55, 0.34, 1.1, glass)
  }

  const endWall: Frame = { o: [L.x0, floor, (L.naveZ0 + L.frontZ) / 2], r: [0, 1], n: [-1, 0] }
  pointedWindow(b, endWall, 0, 0.55, 0.42, 1.25, glass)

  const door = c(PAINT.door)
  pointedWindow(b, naveFront, 0.85, 0, 0.36, 0.9, door, 0.014)

  return b.build()
}

export default function Church() {
  const geometry = useMemo(() => buildChurch(), [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PaperMaterial vertexColors roughness={1} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  )
}
