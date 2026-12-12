'use client'

import { useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import PaperMaterial from '../PaperMaterial'
import { MeshBuilder } from '../hallstatt/meshBuilder'
import { heightAt } from '../hallstatt/HallstattLandscape'
import { sectionById } from '../../../content/portfolio'
import { getBridge, selectTarget, subscribeBridge } from './flightBridge'
import { ZONES, type Zone } from './zones'

const THICK = 0.07

function hingeOrigin(zone: Zone) {
  return zone.hinge === 'back'
    ? { x: (zone.x0 + zone.x1) / 2, z: zone.z0 }
    : { x: zone.x0, z: (zone.z0 + zone.z1) / 2 }
}

function buildFlap(zone: Zone) {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  const o = hingeOrigin(zone)
  const x0 = zone.x0 - o.x
  const x1 = zone.x1 - o.x
  const z0 = zone.z0 - o.z
  const z1 = zone.z1 - o.z
  const accent = c(sectionById(zone.id)?.accent ?? '#C9A267')
  const gold = c('#C9A267')

  b.box(x0, -THICK, z0, x1, 0, z1, c('#FBF8EF'))

  const inset = 0.12
  const line = 0.05
  b.box(x0 + inset, 0, z0 + inset, x1 - inset, 0.012, z0 + inset + line, gold)
  b.box(x0 + inset, 0, z1 - inset - line, x1 - inset, 0.012, z1 - inset, gold)
  b.box(x0 + inset, 0, z0 + inset, x0 + inset + line, 0.012, z1 - inset, gold)
  b.box(x1 - inset - line, 0, z0 + inset, x1 - inset, 0.012, z1 - inset, gold)

  const rx = zone.rest.x - o.x
  const rz = zone.rest.z - o.z
  b.box(rx - 0.16, 0, rz - 0.16, rx + 0.16, 0.014, rz + 0.16, accent)

  return b.build()
}

function buildBracket(zone: Zone) {
  const b = new MeshBuilder()
  const c = (hex: string) => new THREE.Color(hex)
  let low = Infinity

  for (let x = zone.x0; x <= zone.x1; x += 0.4) low = Math.min(low, heightAt(x, zone.z1))
  const bottom = low - 0.3
  const top = zone.y - THICK

  b.quad([zone.x0, top, zone.z1], [zone.x1, top, zone.z1], [zone.x1, bottom, zone.z1], [zone.x0, bottom, zone.z1], c('#D9CDB8'))
  b.tri([zone.x0, top, zone.z0 + 0.2], [zone.x0, top, zone.z1], [zone.x0, bottom, zone.z1], c('#CFC3AB'))
  b.tri([zone.x1, top, zone.z1], [zone.x1, top, zone.z0 + 0.2], [zone.x1, bottom, zone.z1], c('#CFC3AB'))

  return b.build()
}

function Chip({ zone }: { zone: Zone }) {
  const ui = useSyncExternalStore(subscribeBridge, getBridge, getBridge)
  const section = sectionById(zone.id)
  const chosen = ui.target === zone.id
  const open = ui.phase === 'ready'

  return (
    <button
      type="button"
      onClick={() => selectTarget(zone.id)}
      disabled={!open}
      aria-pressed={chosen}
      style={{
        padding: '4px 11px',
        borderRadius: 999,
        border: `1.5px solid ${section?.accent ?? '#2b3a33'}`,
        background: chosen ? (section?.accent ?? '#2b3a33') : 'rgba(255, 253, 247, 0.94)',
        color: chosen ? '#fff' : '#2b3a33',
        font: '600 12px system-ui, sans-serif',
        whiteSpace: 'nowrap',
        cursor: open ? 'pointer' : 'default',
      }}
    >
      {zone.place}
    </button>
  )
}

export default function Decks() {
  const geometry = useMemo(() => ZONES.map((zone) => buildFlap(zone)), [])
  const bracket = useMemo(() => buildBracket(ZONES.filter((zone) => zone.id === 'journey')[0]), [])
  const groups = useRef<(THREE.Group | null)[]>([])
  const motion = useRef(ZONES.map(() => ({ open: 0, speed: 0 })))

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const target = getBridge().target

    ZONES.forEach((zone, i) => {
      const group = groups.current[i]
      const m = motion.current[i]
      if (!group) return

      const goal = target === zone.id ? 1 : 0
      m.speed += (46 * (goal - m.open) - 9 * m.speed) * dt
      m.open = Math.min(1.04, Math.max(0, m.open + m.speed * dt))

      const folded = (Math.PI / 2) * (1 - m.open)
      if (zone.hinge === 'back') group.rotation.x = -folded
      else group.rotation.z = folded
    })
  })

  return (
    <group>
      <mesh geometry={bracket} receiveShadow>
        <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
      </mesh>

      {ZONES.map((zone, i) => {
        const o = hingeOrigin(zone)

        return (
          <group key={zone.id}>
            <group
              position={[o.x, zone.y, o.z]}
              ref={(el: THREE.Group | null) => {
                groups.current[i] = el
              }}
            >
              <mesh geometry={geometry[i]} castShadow receiveShadow>
                <PaperMaterial vertexColors flatShading side={THREE.DoubleSide} />
              </mesh>
            </group>

            <Html position={[zone.label.x, zone.label.y, zone.label.z]} center zIndexRange={[5, 0]}>
              <Chip zone={zone} />
            </Html>
          </group>
        )
      })}
    </group>
  )
}
