'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { coast, heightAt } from './HallstattLandscape'
import { tallTouches } from './TallBuilding'

const WALLS = ['#F5EFE3', '#E9D9BE', '#E3C3AE', '#D7B9A0', '#EFE4D0', '#C9D3BD']
const ROOFS = ['#9A6A57', '#8A5E50', '#7B6A66', '#A0715C']
const WINDOW = '#5E7480'

const ROW_DEPTHS = [1.7, 3.8, 5.9, 7.9]

type House = {
  x: number
  z: number
  w: number
  d: number
  h: number
  roofH: number
  ridgeAlongX: boolean
  wall: string
  roof: string
}

function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

function overlaps(a: House, b: House) {
  const gap = 0.12
  return (
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap &&
    Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap
  )
}

export function planHouses(): House[] {
  const houses: House[] = []

  ROW_DEPTHS.forEach((depth, row) => {
    let x = -16 + hash(row * 7.1) * 1.5
    let i = 0

    while (x < 16) {
      const seed = row * 100 + i
      const w = 1.25 + hash(seed + 1) * 0.55
      const d = 1.05 + hash(seed + 2) * 0.3
      const gap = 0.2 + hash(seed + 3) * 0.45
      const cx = x + w / 2
      const cz = coast(cx) - depth - hash(seed + 5) * 0.2

      const churchSpot = Math.abs(cx) < 3.2 && row < 2
      const ridgeAlongX = hash(seed + 6) > 0.45

      const house: House = {
        x: cx,
        z: cz,
        w,
        d,
        h: 1.1 + hash(seed + 7) * 0.7,
        roofH: ((ridgeAlongX ? d : w) / 2) * 0.75,
        ridgeAlongX,
        wall: WALLS[Math.floor(hash(seed + 8) * WALLS.length)],
        roof: ROOFS[Math.floor(hash(seed + 9) * ROOFS.length)],
      }

      const keep =
        hash(seed + 4) > 0.12 &&
        !churchSpot &&
        !tallTouches(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, 0.3)
      if (keep && !houses.some((other) => overlaps(other, house))) {
        houses.push(house)
      }

      x += w + gap
      i++
    }
  })

  return houses
}

function buildVillage(houses: House[]) {
  const positions: number[] = []
  const colors: number[] = []

  function tri(a: number[], b: number[], c: number[], color: THREE.Color) {
    ;[a, b, c].forEach((p) => {
      positions.push(p[0], p[1], p[2])
      colors.push(color.r, color.g, color.b)
    })
  }

  function quad(a: number[], b: number[], c: number[], d: number[], color: THREE.Color) {
    tri(a, b, c, color)
    tri(a, c, d, color)
  }

  houses.forEach((house) => {
    const x0 = house.x - house.w / 2
    const x1 = house.x + house.w / 2
    const z0 = house.z - house.d / 2
    const z1 = house.z + house.d / 2

    const corners = [
      heightAt(x0, z0),
      heightAt(x1, z0),
      heightAt(x0, z1),
      heightAt(x1, z1),
    ]

    const bottom = Math.min(...corners) - 0.06
    const top = corners.reduce((sum, y) => sum + y, 0) / 4 + house.h
    const ridge = top + house.roofH
    const over = 0.12

    const wall = new THREE.Color(house.wall)
    const roof = new THREE.Color(house.roof)
    const shade = wall.clone().multiplyScalar(0.92)
    const glass = new THREE.Color(WINDOW)

    quad([x0, bottom, z1], [x1, bottom, z1], [x1, top, z1], [x0, top, z1], wall)
    quad([x1, bottom, z0], [x0, bottom, z0], [x0, top, z0], [x1, top, z0], shade)
    quad([x0, bottom, z0], [x0, bottom, z1], [x0, top, z1], [x0, top, z0], shade)
    quad([x1, bottom, z1], [x1, bottom, z0], [x1, top, z0], [x1, top, z1], wall)

    if (house.ridgeAlongX) {
      quad(
        [x0 - over, top, z1 + over],
        [x1 + over, top, z1 + over],
        [x1 + over, ridge, house.z],
        [x0 - over, ridge, house.z],
        roof
      )
      quad(
        [x1 + over, top, z0 - over],
        [x0 - over, top, z0 - over],
        [x0 - over, ridge, house.z],
        [x1 + over, ridge, house.z],
        roof
      )
      tri([x0, top, z0], [x0, top, z1], [x0, ridge, house.z], shade)
      tri([x1, top, z1], [x1, top, z0], [x1, ridge, house.z], wall)
    } else {
      quad(
        [x1 + over, top, z0 - over],
        [x1 + over, top, z1 + over],
        [house.x, ridge, z1 + over],
        [house.x, ridge, z0 - over],
        roof
      )
      quad(
        [x0 - over, top, z1 + over],
        [x0 - over, top, z0 - over],
        [house.x, ridge, z0 - over],
        [house.x, ridge, z1 + over],
        roof
      )
      tri([x0, top, z1], [x1, top, z1], [house.x, ridge, z1], wall)
      tri([x1, top, z0], [x0, top, z0], [house.x, ridge, z0], shade)
    }

    const floors = house.h > 1.45 ? 2 : 1
    const columns = Math.max(1, Math.floor((house.w - 0.3) / 0.5))
    const frontGround = heightAt(house.x, z1)

    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < columns; c++) {
        const wx = house.x + (c - (columns - 1) / 2) * 0.5
        const wy = frontGround + 0.3 + f * 0.6
        const wz = z1 + 0.012

        quad(
          [wx - 0.085, wy, wz],
          [wx + 0.085, wy, wz],
          [wx + 0.085, wy + 0.24, wz],
          [wx - 0.085, wy + 0.24, wz],
          glass
        )
      }
    }
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

export default function VillageHouses() {
  const geometry = useMemo(() => buildVillage(planHouses()), [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PaperMaterial
        vertexColors
        roughness={1}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
