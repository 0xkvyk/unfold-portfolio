'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import PaperMaterial from '../PaperMaterial'
import { coast, heightAt } from './HallstattLandscape'
import { planHouses } from './VillageHouses'
import { churchLayout } from './Church'
import { tallTouches } from './TallBuilding'
import { MeshBuilder } from './meshBuilder'

const GREENS = ['#3F6650', '#4A7458', '#5B8460', '#6F9468']
const TRUNK = '#7B6049'

const SPACING = 0.45
const FOREST_START = 9.8
const TREE_LINE_LOW = 5.6
const TREE_LINE_HIGH = 7.9
const MAX_SLOPE = 2.0
const MAX_TREES = 1600

function hash(n: number) {
  const s = Math.sin(n * 91.3 + 17.7) * 43758.5453
  return s - Math.floor(s)
}

function slopeAt(x: number, z: number) {
  const dx = heightAt(x + 0.3, z) - heightAt(x - 0.3, z)
  const dz = heightAt(x, z + 0.3) - heightAt(x, z - 0.3)
  return Math.hypot(dx, dz) / 0.6
}

export type Tree = { x: number; z: number; y: number; height: number; shade: number }

export function planTrees(): Tree[] {
  const houses = planHouses()
  const church = churchLayout()
  const trees: Tree[] = []
  let n = 0

  for (let gz = -21.5; gz <= 21.5 && trees.length < MAX_TREES; gz += SPACING) {
    for (let gx = -23.5; gx <= 23.5 && trees.length < MAX_TREES; gx += SPACING) {
      n++
      const x = gx + (hash(n) - 0.5) * SPACING * 0.9
      const z = gz + (hash(n + 4000) - 0.5) * SPACING * 0.9

      const depth = coast(x) - z
      if (depth < 1.4) continue

      const y = heightAt(x, z)
      if (y < 0.45 || y > TREE_LINE_HIGH) continue
      if (slopeAt(x, z) > MAX_SLOPE) continue

      let keep: number
      if (depth < FOREST_START) {
        keep = 0.18
      } else if (y < TREE_LINE_LOW) {
        keep = 0.95
      } else {
        keep = 0.95 * (1 - (y - TREE_LINE_LOW) / (TREE_LINE_HIGH - TREE_LINE_LOW))
      }
      if (hash(n + 8000) > keep) continue

      const margin = 0.75
      const nearHouse = houses.some(
        (h) =>
          Math.abs(x - h.x) < h.w / 2 + margin &&
          Math.abs(z - h.z) < h.d / 2 + margin + 0.1
      )
      if (nearHouse) continue

      const nearChurch =
        x > church.x0 - 1.0 &&
        x < church.towerX1 + 1.0 &&
        z > church.naveZ0 - 1.0 &&
        z < church.frontZ + 1.0
      if (nearChurch) continue
      if (tallTouches(x, x, z, z, 0.8)) continue

      const patch = 0.5 + 0.5 * Math.sin(x * 0.45 + 1.2) * Math.sin(z * 0.38 - 0.4)
      trees.push({
        x,
        z,
        y,
        height: 1.1 + hash(n + 12000) * 1.1,
        shade: Math.min(
          GREENS.length - 1,
          Math.floor((patch * 0.55 + hash(n + 16000) * 0.45) * GREENS.length)
        ),
      })
    }
  }

  return trees
}

function buildForest(trees: Tree[]) {
  const b = new MeshBuilder()
  const trunk = new THREE.Color(TRUNK)

  trees.forEach((t) => {
    const base = t.y - 0.06
    const h = t.height
    const half = h * 0.2
    const color = new THREE.Color(GREENS[t.shade])

    b.box(t.x - 0.04, base, t.z - 0.04, t.x + 0.04, base + h * 0.22, t.z + 0.04, trunk)

    b.pyramid(t.x, t.z, half, base + h * 0.14, base + h * 0.58, color)
    b.pyramid(t.x, t.z, half * 0.74, base + h * 0.4, base + h * 0.82, color)
    b.pyramid(t.x, t.z, half * 0.46, base + h * 0.64, base + h, color)
  })

  return b.build()
}

export default function Trees({ receive = true }: { receive?: boolean }) {
  const geometry = useMemo(() => buildForest(planTrees()), [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow={receive}>
      <PaperMaterial vertexColors roughness={1} metalness={0} flatShading />
    </mesh>
  )
}
