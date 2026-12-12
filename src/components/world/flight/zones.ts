import { coast, heightAt } from '../hallstatt/HallstattLandscape'
import { churchLayout } from '../hallstatt/Church'
import { PIER_X } from '../hallstatt/Harbour'
import { tallFootprint } from '../hallstatt/TallBuilding'

export const PLANE_REST = 0.42
export const CLIFF = { x0: -5, x1: 4, z0: 14.5, z1: 21.8, top: 9.0 }
export const LAUNCH = { x: -0.5, z: 15.7, y: CLIFF.top + PLANE_REST, yaw: Math.PI }

export type Spot = { x: number; y: number; z: number }

export type Zone = {
  id: string
  place: string
  hinge: 'back' | 'west'
  x0: number
  x1: number
  z0: number
  z1: number
  y: number
  rest: Spot
  yaw: number
  approach: number
  boost: number
  climb: number
  mid: { x: number; z: number; yaw: number }
  view: { pos: Spot; look: Spot }
  label: Spot
}

function churchZone(): Zone {
  const L = churchLayout()
  const cx = (L.naveX1 + L.towerX1) / 2
  const z0 = L.frontZ + 0.28
  const z1 = z0 + 2.3
  const y = 0.34
  const cz = (z0 + z1) / 2

  return {
    id: 'about',
    place: 'Church',
    hinge: 'back',
    x0: cx - 1.5,
    x1: cx + 0.9,
    z0,
    z1,
    y,
    rest: { x: cx - 0.3, y: y + PLANE_REST, z: cz },
    yaw: Math.PI,
    approach: 9,
    boost: 1.4,
    climb: 0.16,
    mid: { x: 8.2, z: 1, yaw: -1.61 },
    view: { pos: { x: cx + 4.4, y: 3.2, z: cz + 8.2 }, look: { x: cx, y: 2.8, z: L.towerZ0 } },
    label: { x: cx, y: y + 2.9, z: z0 },
  }
}

function harbourZone(): Zone {
  const base = coast(PIER_X)
  const x0 = PIER_X + 1.5
  const z0 = base + 4.7 - 0.4
  const y = 0.17
  const cz = z0 + 1.2

  return {
    id: 'projects',
    place: 'Harbour',
    hinge: 'west',
    x0,
    x1: x0 + 2.6,
    z0,
    z1: z0 + 2.4,
    y,
    rest: { x: x0 + 1.6, y: y + PLANE_REST, z: cz },
    yaw: Math.PI,
    approach: 8.5,
    boost: 1.4,
    climb: 0.16,
    mid: { x: 10.4, z: 8.3, yaw: 0.04 },
    view: { pos: { x: x0 + 4.6, y: 2.6, z: cz + 4.4 }, look: { x: PIER_X - 0.6, y: 1.0, z: base + 1.4 } },
    label: { x: x0 + 1.3, y: y + 2.7, z: cz },
  }
}

function towerZone(): Zone {
  const f = tallFootprint()
  const y = f.roof + 0.02

  return {
    id: 'library',
    place: 'Tall building',
    hinge: 'back',
    x0: f.cx - 0.9,
    x1: f.cx + 0.9,
    z0: f.cz - 0.9,
    z1: f.cz + 0.9,
    y,
    rest: { x: f.cx, y: y + PLANE_REST, z: f.cz + 0.15 },
    yaw: Math.PI,
    approach: 9.5,
    boost: 1.4,
    climb: 0.16,
    mid: { x: -14.8, z: 8.9, yaw: -1.89 },
    view: { pos: { x: f.cx + 4.2, y: y + 2.4, z: f.cz + 6.2 }, look: { x: f.cx, y: y - 0.6, z: f.cz } },
    label: { x: f.cx, y: y + 2.2, z: f.cz },
  }
}

export const LEDGE = { x: -4, z: -19.4, size: 2.8 }

export function ledgeLevel() {
  let top = -Infinity

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    for (const r of [0, 0.6, 1.1]) {
      top = Math.max(top, heightAt(LEDGE.x + Math.cos(a) * r, LEDGE.z + Math.sin(a) * r))
    }
  }

  return top + 0.1
}

function alpsZone(): Zone {
  const half = LEDGE.size / 2
  const y = ledgeLevel()

  return {
    id: 'journey',
    place: 'Alps',
    hinge: 'back',
    x0: LEDGE.x - half,
    x1: LEDGE.x + half,
    z0: LEDGE.z - half,
    z1: LEDGE.z + half,
    y,
    rest: { x: LEDGE.x, y: y + PLANE_REST, z: LEDGE.z },
    yaw: Math.PI,
    approach: 12,
    boost: 1.7,
    climb: 0.4,
    mid: { x: 0.8, z: 3.7, yaw: -0.58 },
    view: { pos: { x: LEDGE.x + 3.6, y: y + 2.2, z: LEDGE.z + 6.4 }, look: { x: LEDGE.x, y: y + 0.6, z: LEDGE.z - 1 } },
    label: { x: LEDGE.x, y: y + 2.4, z: LEDGE.z },
  }
}

export const ZONES: Zone[] = [churchZone(), harbourZone(), towerZone(), alpsZone()]

export function zoneById(id: string | null) {
  if (!id) return null
  return ZONES.find((zone) => zone.id === id) ?? null
}
