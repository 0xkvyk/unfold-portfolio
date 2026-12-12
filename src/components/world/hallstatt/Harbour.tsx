'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { coast } from './HallstattLandscape'
import { MeshBuilder, type Point } from './meshBuilder'

export const PIER_X = 9.5

const PAINT = {
  deck: '#B89A78',
  deckDark: '#A78B6D',
  post: '#8B7058',
  wall: '#C9AA86',
  roof: '#8A5E50',
  door: '#5A4535',
  interior: '#D9CDB8',
}

const HULLS = ['#FFFDF7', '#E3A98F', '#B5D9E5', '#E9D9BE']
const SAILS = ['#FFFDF7', '#E07A5F', '#F4F5F0']

const DECK_BOTTOM = 0.1
const DECK_TOP = 0.17

type Boat = {
  x: number
  z: number
  heading: number
  length: number
  hull: string
  sail?: string
}

export function planBoats(): Boat[] {
  const base = coast(PIER_X)
  const boats: Boat[] = []
  const moored = [2.3, 3.5]

  ;[-1, 1].forEach((side, s) => {
    moored.forEach((zc, k) => {
      boats.push({
        x: PIER_X + side * 0.82,
        z: base + zc,
        heading: side * 0.04,
        length: 1.0,
        hull: HULLS[(s * 2 + k) % HULLS.length],
      })
    })
  })

  boats.push({ x: PIER_X + 3.6, z: base + 3.0, heading: 0.6, length: 1.3, hull: HULLS[0], sail: SAILS[1] })
  boats.push({ x: PIER_X - 4.2, z: base + 4.4, heading: -0.5, length: 1.3, hull: HULLS[2], sail: SAILS[0] })
  boats.push({ x: PIER_X + 1.2, z: base + 8, heading: 2.4, length: 1.4, hull: HULLS[3], sail: SAILS[2] })
  boats.push({ x: -1.6, z: coast(-1.6) + 1.8, heading: 0.2, length: 1.0, hull: HULLS[1] })
  boats.push({ x: 2.6, z: coast(2.6) + 3.6, heading: -0.7, length: 1.3, hull: HULLS[0], sail: SAILS[1] })

  return boats
}

function addBoat(b: MeshBuilder, boat: Boat) {
  const { x, z, heading, length, hull, sail } = boat
  const cos = Math.cos(heading)
  const sin = Math.sin(heading)
  const w = length * 0.46
  const y0 = -0.03
  const y1 = 0.22

  const at = (lx: number, y: number, lz: number): Point => [
    x + lx * cos + lz * sin,
    y,
    z - lx * sin + lz * cos,
  ]

  const top: [number, number][] = [
    [0, length / 2],
    [w / 2, length * 0.12],
    [w * 0.43, -length / 2],
    [-w * 0.43, -length / 2],
    [-w / 2, length * 0.12],
  ]

  const bottom = top.map(([a, c]) => [a * 0.55, c * 0.85] as [number, number])
  const hullColor = new THREE.Color(hull)
  const hullShade = hullColor.clone().multiplyScalar(0.9)
  const inside = new THREE.Color(PAINT.interior)

  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length
    b.quad(
      at(top[i][0], y1, top[i][1]),
      at(top[j][0], y1, top[j][1]),
      at(bottom[j][0], y0, bottom[j][1]),
      at(bottom[i][0], y0, bottom[i][1]),
      i < 2 || i === 4 ? hullColor : hullShade
    )
    b.tri(at(0, y1 - 0.06, 0), at(top[i][0], y1, top[i][1]), at(top[j][0], y1, top[j][1]), inside)
  }

  if (sail) {
    const sailColor = new THREE.Color(sail)
    b.tri(at(0, y1, -length * 0.28), at(0, y1, length * 0.36), at(0, y1 + length * 0.75, -length * 0.28), sailColor)
    b.tri(at(0, y1, -length * 0.34), at(0, y1, -length * 0.28), at(0, y1 + length * 0.6, -length * 0.34), sailColor.clone().multiplyScalar(0.9))
  }
}

function buildHarbour() {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  const base = coast(PIER_X)

  const zStart = base - 0.5
  const zEnd = base + 4.7
  const half = 0.35

  for (let z = zStart, i = 0; z < zEnd; z += 0.26, i++) {
    b.box(
      PIER_X - half,
      DECK_BOTTOM,
      z,
      PIER_X + half,
      DECK_TOP,
      Math.min(z + 0.23, zEnd),
      c(i % 2 ? PAINT.deck : PAINT.deckDark)
    )
  }

  b.box(PIER_X - 1.5, DECK_BOTTOM, zEnd, PIER_X + 1.5, DECK_TOP, zEnd + 0.6, c(PAINT.deck))

  for (let z = zStart + 0.3; z < zEnd; z += 1.2) {
    for (const side of [-1, 1]) {
      b.box(PIER_X + side * 0.4 - 0.05, -0.45, z - 0.05, PIER_X + side * 0.4 + 0.05, 0.32, z + 0.05, c(PAINT.post))
    }
  }

  for (const side of [-1, 1]) {
    for (const z of [zEnd + 0.05, zEnd + 0.55]) {
      b.box(PIER_X + side * 1.5 - 0.05, -0.45, z - 0.05, PIER_X + side * 1.5 + 0.05, 0.32, z + 0.05, c(PAINT.post))
    }
  }

  const hx0 = PIER_X - 1.85
  const hx1 = PIER_X - half
  const hz0 = base + 0.3
  const hz1 = base + 1.55

  b.box(hx0 - 0.1, DECK_BOTTOM, hz0 - 0.1, hx1, DECK_TOP, hz1 + 0.1, c(PAINT.deck))

  for (const x of [hx0, hx1 - 0.08]) {
    for (const z of [hz0, hz1 - 0.08]) {
      b.box(x, -0.45, z, x + 0.08, DECK_BOTTOM, z + 0.08, c(PAINT.post))
    }
  }

  b.box(hx0, DECK_TOP, hz0, hx1, DECK_TOP + 0.85, hz1, c(PAINT.wall))
  b.gableRoof(hx0, hx1, hz0, hz1, DECK_TOP + 0.85, DECK_TOP + 1.4, false, c(PAINT.roof), c(PAINT.wall))
  const doorX = (hx0 + hx1) / 2
  b.quad(
    [doorX - 0.25, DECK_TOP, hz1 + 0.012],
    [doorX + 0.25, DECK_TOP, hz1 + 0.012],
    [doorX + 0.25, DECK_TOP + 0.6, hz1 + 0.012],
    [doorX - 0.25, DECK_TOP + 0.6, hz1 + 0.012],
    c(PAINT.door)
  )

  planBoats().forEach((boat) => addBoat(b, boat))

  return b.build()
}

export default function Harbour() {
  const geometry = useMemo(() => buildHarbour(), [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PaperMaterial vertexColors roughness={1} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  )
}
