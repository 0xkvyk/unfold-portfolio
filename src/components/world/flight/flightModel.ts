import type { Contact, FlightWorld } from './colliders'

export type FlightInput = { turn: number; lift: number }

export type FlightState = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  turnRate: number
  speed: number
  flutter: number
}

export const FLIGHT = {
  baseSpeed: 7,
  maxTurnRate: 1.3,
  maxPitch: 0.5,
  glide: -0.08,
  clearance: 1.8,
  canopyMargin: 0.5,
  ceiling: 28,
  softWidth: 22,
  softDepth: 20,
  hardWidth: 23.5,
  hardDepth: 21.5,
  flutterSeconds: 1.2,
  impactSpeed: 2.2,
  scrapeRate: 5,
}

export function createFlight(): FlightState {
  return {
    x: -8,
    y: 7,
    z: 18,
    yaw: Math.PI,
    pitch: 0,
    roll: 0,
    turnRate: 0,
    speed: FLIGHT.baseSpeed,
    flutter: 0,
  }
}

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value))
}

function approach(value: number, target: number, rate: number, dt: number) {
  return value + (target - value) * (1 - Math.exp(-rate * dt))
}

export function wrapAngle(angle: number) {
  let a = angle
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

function scrape(s: FlightState, contact: Contact, step: number) {
  const forwardX = Math.sin(s.yaw)
  const forwardZ = Math.cos(s.yaw)
  const into = forwardX * contact.nx + forwardZ * contact.nz

  if (into >= -0.02) return

  if (-into * s.speed > FLIGHT.impactSpeed && s.flutter < 0.3) {
    s.speed = Math.max(s.speed * 0.5, 2.5)
    s.pitch = Math.min(s.pitch + 0.12, FLIGHT.maxPitch)
    s.flutter = 1
  }

  let tx = forwardX - into * contact.nx
  let tz = forwardZ - into * contact.nz
  const length = Math.hypot(tx, tz)

  if (length < 0.2) {
    const a = Math.atan2(-contact.nz, contact.nx)
    const b = Math.atan2(contact.nz, -contact.nx)
    const wanted = s.turnRate > 0 ? -1 : 1
    const target = Math.sign(wrapAngle(a - s.yaw)) === wanted ? a : b
    tx = Math.sin(target)
    tz = Math.cos(target)
  } else {
    tx /= length
    tz /= length
  }

  const target = Math.atan2(tx, tz)
  s.yaw += wrapAngle(target - s.yaw) * (1 - Math.exp(-FLIGHT.scrapeRate * step))
}

export function stepFlight(s: FlightState, input: FlightInput, dt: number, world: FlightWorld) {
  const step = clamp(dt, 0, 0.05)
  const f = s.flutter
  const control = 1 - 0.6 * f

  s.turnRate = approach(s.turnRate, clamp(input.turn, -1, 1) * control, 6, step)
  s.yaw -= s.turnRate * FLIGHT.maxTurnRate * step

  const wantedPitch = clamp(input.lift, -1, 1) * FLIGHT.maxPitch * control + FLIGHT.glide - 0.4 * f
  s.pitch = approach(s.pitch, wantedPitch, 4, step)

  const climb = s.pitch / FLIGHT.maxPitch
  const wantedSpeed = (FLIGHT.baseSpeed - 4 * climb * (1 - f)) * (1 - 0.45 * f)
  s.speed = approach(s.speed, wantedSpeed, 1.5, step)

  const outside = Math.abs(s.x) > FLIGHT.softWidth || Math.abs(s.z) > FLIGHT.softDepth
  if (outside) {
    const towardCentre = Math.atan2(-s.x, -s.z)
    s.yaw += clamp(wrapAngle(towardCentre - s.yaw), -1, 1) * 2 * step
  }

  s.x += Math.sin(s.yaw) * Math.cos(s.pitch) * s.speed * step
  s.z += Math.cos(s.yaw) * Math.cos(s.pitch) * s.speed * step
  s.y += Math.sin(s.pitch) * s.speed * step

  s.x = clamp(s.x, -FLIGHT.hardWidth, FLIGHT.hardWidth)
  s.z = clamp(s.z, -FLIGHT.hardDepth, FLIGHT.hardDepth)

  const keepAboveGround = () => {
    const floor = Math.max(world.groundAt(s.x, s.z), 0.02) + FLIGHT.clearance
    if (s.y < floor) {
      s.y = floor
      if (s.pitch < 0.05) s.pitch = approach(s.pitch, 0.05, 8, step)
    }
  }

  keepAboveGround()

  const canopy = world.canopyAt ? world.canopyAt(s.x, s.z) : 0
  if (canopy > 0) {
    const brush = canopy + FLIGHT.canopyMargin
    if (s.y < brush) s.y += (brush - s.y) * (1 - Math.exp(-10 * step))
  }

  const contact = world.resolve ? world.resolve(s) : null
  if (contact) {
    if (contact.ny > 0) {
      if (s.pitch < 0.05) s.pitch = approach(s.pitch, 0.05, 8, step)
    } else {
      scrape(s, contact, step)
    }
    keepAboveGround()
  }

  if (s.y > FLIGHT.ceiling) {
    s.y = FLIGHT.ceiling
    if (s.pitch > 0) s.pitch = approach(s.pitch, 0, 8, step)
  }

  s.flutter = Math.max(0, s.flutter - step / FLIGHT.flutterSeconds)
  s.roll = approach(s.roll, s.turnRate * 0.7, 6, step)
}
