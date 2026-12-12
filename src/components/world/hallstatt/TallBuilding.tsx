'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { coast, heightAt } from './HallstattLandscape'
import { MeshBuilder } from './meshBuilder'

export const TALL = { x: -8.6, size: 2.0, height: 6.2, roofSlab: 0.1 }

export function tallFootprint() {
  const half = TALL.size / 2
  const cx = TALL.x
  const cz = coast(cx) - 2.6
  const x0 = cx - half
  const x1 = cx + half
  const z0 = cz - half
  const z1 = cz + half
  const base = Math.min(heightAt(x0, z0), heightAt(x1, z0), heightAt(x0, z1), heightAt(x1, z1)) - 0.06
  const top = base + TALL.height

  return { cx, cz, x0, x1, z0, z1, base, top, roof: top + TALL.roofSlab }
}

export function tallTouches(x0: number, x1: number, z0: number, z1: number, margin: number) {
  const f = tallFootprint()
  return x1 > f.x0 - margin && x0 < f.x1 + margin && z1 > f.z0 - margin && z0 < f.z1 + margin
}

function buildTower() {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  const f = tallFootprint()
  const wall = c('#F0E6D2')
  const band = c('#D9C7A8')
  const glass = c('#5E7480')
  const slab = c('#9A6A57')
  const door = c('#6B4F3A')

  b.box(f.x0, f.base, f.z0, f.x1, f.top, f.z1, wall)
  b.box(f.x0 - 0.1, f.top, f.z0 - 0.1, f.x1 + 0.1, f.top + TALL.roofSlab, f.z1 + 0.1, slab)

  for (let k = 1; k <= 4; k++) {
    const y = f.base + k * 1.2
    b.box(f.x0 - 0.04, y, f.z0 - 0.04, f.x1 + 0.04, y + 0.07, f.z1 + 0.04, band)
  }

  for (const rib of [-0.5, 0.5]) {
    b.box(f.cx + rib - 0.04, f.base, f.z1, f.cx + rib + 0.04, f.top, f.z1 + 0.06, band)
  }

  for (let floor = 0; floor < 5; floor++) {
    const y = f.base + 0.55 + floor * 1.1
    for (const u of [-0.62, 0, 0.62]) {
      if (floor === 0 && u === 0) continue
      b.quad([f.cx + u - 0.14, y, f.z1 + 0.012], [f.cx + u + 0.14, y, f.z1 + 0.012], [f.cx + u + 0.14, y + 0.5, f.z1 + 0.012], [f.cx + u - 0.14, y + 0.5, f.z1 + 0.012], glass)
      b.quad([f.x0 - 0.012, y, f.cz + u - 0.14], [f.x0 - 0.012, y, f.cz + u + 0.14], [f.x0 - 0.012, y + 0.5, f.cz + u + 0.14], [f.x0 - 0.012, y + 0.5, f.cz + u - 0.14], glass)
      b.quad([f.x1 + 0.012, y, f.cz + u + 0.14], [f.x1 + 0.012, y, f.cz + u - 0.14], [f.x1 + 0.012, y + 0.5, f.cz + u - 0.14], [f.x1 + 0.012, y + 0.5, f.cz + u + 0.14], glass)
    }
  }

  b.quad([f.cx - 0.22, f.base, f.z1 + 0.012], [f.cx + 0.22, f.base, f.z1 + 0.012], [f.cx + 0.22, f.base + 0.8, f.z1 + 0.012], [f.cx - 0.22, f.base + 0.8, f.z1 + 0.012], door)

  return b.build()
}

export default function TallBuilding() {
  const geometry = useMemo(() => buildTower(), [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PaperMaterial vertexColors roughness={1} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  )
}
