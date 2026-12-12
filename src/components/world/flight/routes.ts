import { dubinsPoints, type Pose2 } from './dubins'
import { LAUNCH, type Zone } from './zones'

export const CRUISE_SPEED = 8
export const BRAKE_DISTANCE = 5
export const HOVER = 0.55
const STEP = 0.1

type P = [number, number]

export type Route = {
  zone: Zone
  length: number
  xs: number[]
  zs: number[]
  y0: number
  yL: number
  yA: number
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

function smooth(t: number) {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}

function dist(a: P, b: P) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

export const TURN_RADIUS = 3.6

export function approachPose(zone: Zone): Pose2 {
  return {
    x: zone.rest.x - Math.sin(zone.yaw) * zone.approach,
    z: zone.rest.z - Math.cos(zone.yaw) * zone.approach,
    yaw: zone.yaw,
  }
}

export function buildRoute(zone: Zone): Route | null {
  const start: Pose2 = { x: LAUNCH.x, z: LAUNCH.z, yaw: LAUNCH.yaw }
  const mid: Pose2 = { x: zone.mid.x, z: zone.mid.z, yaw: zone.mid.yaw }
  const end = approachPose(zone)

  const first = dubinsPoints(start, mid, TURN_RADIUS, STEP)
  const second = dubinsPoints(mid, end, TURN_RADIUS, STEP)
  if (!first.length || !second.length) return null

  const line: P[] = [...first, ...second.slice(1)]
  const t: P = [zone.rest.x, zone.rest.z]
  const run = Math.hypot(t[0] - end.x, t[1] - end.z)
  const steps = Math.round(run / STEP)
  for (let i = 1; i <= steps; i++) {
    const k = i / steps
    line.push([end.x + (t[0] - end.x) * k, end.z + (t[1] - end.z) * k])
  }

  const cumulative = [0]
  for (let i = 1; i < line.length; i++) cumulative.push(cumulative[i - 1] + dist(line[i - 1], line[i]))
  const total = cumulative[cumulative.length - 1]

  const xs: number[] = []
  const zs: number[] = []
  let j = 0
  for (let d = 0; d < total; d += STEP) {
    while (cumulative[j + 1] < d) j++
    const k = (d - cumulative[j]) / (cumulative[j + 1] - cumulative[j])
    xs.push(line[j][0] + (line[j + 1][0] - line[j][0]) * k)
    zs.push(line[j][1] + (line[j + 1][1] - line[j][1]) * k)
  }
  xs.push(t[0])
  zs.push(t[1])

  const y0 = LAUNCH.y
  const yL = zone.rest.y
  const yA = Math.max(y0, yL + HOVER) + zone.boost

  return { zone, length: (xs.length - 1) * STEP, xs, zs, y0, yL, yA }
}

export function altitude(r: Route, d: number) {
  const run = r.length - BRAKE_DISTANCE

  if (d >= run) {
    const u = clamp((r.length - d) / BRAKE_DISTANCE, 0, 1)
    return r.yL + HOVER * smooth(u)
  }

  const yT = r.yL + HOVER
  const s = clamp(d / run, 0, 1)
  const climb = r.zone.climb

  if (s < climb) return r.y0 + (r.yA - r.y0) * Math.sin((Math.PI / 2) * (s / climb))

  const v = (s - climb) / (1 - climb)
  return yT + (r.yA - yT) * (1 - smooth(v))
}

function sample(r: Route, d: number): [number, number] {
  const f = clamp(d, 0, r.length) / STEP
  const i = Math.min(Math.floor(f), r.xs.length - 2)
  const k = f - i
  return [r.xs[i] + (r.xs[i + 1] - r.xs[i]) * k, r.zs[i] + (r.zs[i + 1] - r.zs[i]) * k]
}

export function headingAt(r: Route, d: number) {
  const a = sample(r, Math.max(0, d - 0.3))
  const b = sample(r, Math.min(r.length, d + 0.3))
  return Math.atan2(b[0] - a[0], b[1] - a[1])
}

export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }

export function routePose(r: Route, d: number): Pose {
  const [x, z] = sample(r, d)
  const y = altitude(r, d)
  const yaw = headingAt(r, d)

  const slope = (altitude(r, Math.min(r.length, d + 0.2)) - altitude(r, Math.max(0, d - 0.2))) / 0.4
  const u = clamp((r.length - d) / BRAKE_DISTANCE, 0, 1)
  const flare = u < 1 ? 0.16 * 4 * u * (1 - u) : 0
  const pitch = Math.atan(slope) + flare

  let turn = headingAt(r, Math.min(r.length, d + 0.5)) - headingAt(r, Math.max(0, d - 0.5))
  while (turn > Math.PI) turn -= Math.PI * 2
  while (turn < -Math.PI) turn += Math.PI * 2
  const roll = clamp(-turn * 1.6, -0.55, 0.55)

  return { x, y, z, yaw, pitch, roll }
}

export function distanceAt(r: Route, t: number) {
  const brake = Math.min(BRAKE_DISTANCE, r.length / 2)
  const cruiseTime = (r.length - brake) / CRUISE_SPEED
  if (t <= cruiseTime) return CRUISE_SPEED * t

  const tb = t - cruiseTime
  const remaining = Math.max(0, Math.sqrt(brake) - (CRUISE_SPEED * tb) / (2 * Math.sqrt(brake)))
  return r.length - remaining * remaining
}

export function flightTime(r: Route) {
  const brake = Math.min(BRAKE_DISTANCE, r.length / 2)
  return (r.length - brake) / CRUISE_SPEED + (2 * brake) / CRUISE_SPEED
}
