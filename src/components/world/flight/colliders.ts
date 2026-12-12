import { heightAt } from '../hallstatt/HallstattLandscape'
import { planHouses } from '../hallstatt/VillageHouses'
import { churchLayout } from '../hallstatt/Church'
import { planTrees } from '../hallstatt/Trees'

export type Box = { x0: number; x1: number; z0: number; z1: number; top: number }
export type Point3 = { x: number; y: number; z: number }
export type Contact = { nx: number; ny: number; nz: number }

export const PLANE_RADIUS = 0.55
const VERTICAL_MARGIN = 0.35
const ROOF_OVERHANG = 0.12
const CANOPY_CELL = 0.8
const CANOPY_KEY = 4096
const CANOPY_OFFSET = 1000

const CHURCH = {
  naveRidge: 2.75,
  towerHeight: 3.9,
  gableHeight: 0.6,
  spireHeight: 3.0,
  crossHeight: 0.5,
  towerHalf: 0.5,
  spireSlices: 6,
}

export function houseBoxes(): Box[] {
  return planHouses().map((h) => {
    const x0 = h.x - h.w / 2
    const x1 = h.x + h.w / 2
    const z0 = h.z - h.d / 2
    const z1 = h.z + h.d / 2

    const ground = (heightAt(x0, z0) + heightAt(x1, z0) + heightAt(x0, z1) + heightAt(x1, z1)) / 4

    return {
      x0: x0 - ROOF_OVERHANG,
      x1: x1 + ROOF_OVERHANG,
      z0: z0 - ROOF_OVERHANG,
      z1: z1 + ROOF_OVERHANG,
      top: ground + h.h + h.roofH,
    }
  })
}

export function churchFloor() {
  const L = churchLayout()
  let sum = 0
  let count = 0

  for (let x = L.x0 - 0.2; x <= L.towerX1 + 0.2; x += 0.25) {
    for (let z = L.naveZ0 - 0.2; z <= L.frontZ + 0.2; z += 0.25) {
      sum += heightAt(x, z)
      count++
    }
  }

  return sum / count + 0.2
}

export function churchBoxes(): Box[] {
  const L = churchLayout()
  const floor = churchFloor()
  const cx = (L.naveX1 + L.towerX1) / 2
  const cz = (L.towerZ0 + L.frontZ) / 2
  const spireBase = floor + CHURCH.towerHeight
  const boxes: Box[] = []

  boxes.push({
    x0: L.x0 - 0.2,
    x1: L.towerX1 + 0.2,
    z0: L.naveZ0 - 0.2,
    z1: L.frontZ + 0.2,
    top: floor,
  })

  boxes.push({
    x0: L.x0,
    x1: L.naveX1,
    z0: L.naveZ0,
    z1: L.frontZ,
    top: floor + CHURCH.naveRidge,
  })

  boxes.push({
    x0: L.naveX1,
    x1: L.towerX1,
    z0: L.towerZ0,
    z1: L.frontZ,
    top: spireBase + CHURCH.gableHeight,
  })

  for (let k = 1; k < CHURCH.spireSlices; k++) {
    const half = CHURCH.towerHalf * (1 - k / CHURCH.spireSlices)
    const last = k === CHURCH.spireSlices - 1
    boxes.push({
      x0: cx - half,
      x1: cx + half,
      z0: cz - half,
      z1: cz + half,
      top:
        spireBase +
        (CHURCH.spireHeight * (k + 1)) / CHURCH.spireSlices +
        (last ? CHURCH.crossHeight : 0),
    })
  }

  return boxes
}

function canopyKey(ix: number, iz: number) {
  return (ix + CANOPY_OFFSET) * CANOPY_KEY + (iz + CANOPY_OFFSET)
}

export function buildCanopy() {
  const cells = new Map<number, number>()

  for (const tree of planTrees()) {
    const top = tree.y + tree.height
    const reach = tree.height * 0.2
    const fromX = Math.floor((tree.x - reach) / CANOPY_CELL)
    const toX = Math.floor((tree.x + reach) / CANOPY_CELL)
    const fromZ = Math.floor((tree.z - reach) / CANOPY_CELL)
    const toZ = Math.floor((tree.z + reach) / CANOPY_CELL)

    for (let ix = fromX; ix <= toX; ix++) {
      for (let iz = fromZ; iz <= toZ; iz++) {
        const key = canopyKey(ix, iz)
        const known = cells.get(key)
        if (known === undefined || top > known) cells.set(key, top)
      }
    }
  }

  return (x: number, z: number) => {
    const value = cells.get(canopyKey(Math.floor(x / CANOPY_CELL), Math.floor(z / CANOPY_CELL)))
    return value === undefined ? 0 : value
  }
}

export function resolveBoxes(boxes: Box[], p: Point3): Contact | null {
  let contact: Contact | null = null

  for (let pass = 0; pass < 4; pass++) {
    let moved = false

    for (const b of boxes) {
      const left = b.x0 - PLANE_RADIUS
      const right = b.x1 + PLANE_RADIUS
      const back = b.z0 - PLANE_RADIUS
      const front = b.z1 + PLANE_RADIUS
      const ceiling = b.top + VERTICAL_MARGIN

      if (p.x <= left || p.x >= right || p.z <= back || p.z >= front || p.y >= ceiling) continue

      const toLeft = p.x - left
      const toRight = right - p.x
      const toBack = p.z - back
      const toFront = front - p.z
      const toTop = ceiling - p.y
      const shortest = Math.min(toLeft, toRight, toBack, toFront, toTop)

      if (shortest === toTop) {
        p.y = ceiling
        contact = { nx: 0, ny: 1, nz: 0 }
      } else if (shortest === toLeft) {
        p.x = left
        contact = { nx: -1, ny: 0, nz: 0 }
      } else if (shortest === toRight) {
        p.x = right
        contact = { nx: 1, ny: 0, nz: 0 }
      } else if (shortest === toBack) {
        p.z = back
        contact = { nx: 0, ny: 0, nz: -1 }
      } else {
        p.z = front
        contact = { nx: 0, ny: 0, nz: 1 }
      }

      moved = true
    }

    if (!moved) break
  }

  return contact
}

export type FlightWorld = {
  groundAt: (x: number, z: number) => number
  resolve?: (p: Point3) => Contact | null
  canopyAt?: (x: number, z: number) => number
}

export function createFlightWorld(): FlightWorld {
  const boxes = [...houseBoxes(), ...churchBoxes()]
  const canopyAt = buildCanopy()

  return {
    groundAt: heightAt,
    resolve: (p) => resolveBoxes(boxes, p),
    canopyAt,
  }
}
