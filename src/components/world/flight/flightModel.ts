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
}

export const FLIGHT = {
  baseSpeed: 7,
  maxTurnRate: 1.3,
  maxPitch: 0.5,
  glide: -0.08,
  clearance: 1.2,
  ceiling: 28,
  softWidth: 22,
  softDepth: 20,
  hardWidth: 23.5,
  hardDepth: 21.5,
}

export function createFlight(): FlightState {
  return { x: -8, y: 7, z: 18, yaw: Math.PI, pitch: 0, roll: 0, turnRate: 0, speed: FLIGHT.baseSpeed }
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

export function stepFlight(
  s: FlightState,
  input: FlightInput,
  dt: number,
  groundAt: (x: number, z: number) => number
) {
  const step = clamp(dt, 0, 0.05)

  s.turnRate = approach(s.turnRate, clamp(input.turn, -1, 1), 6, step)
  s.yaw -= s.turnRate * FLIGHT.maxTurnRate * step

  const wantedPitch = clamp(input.lift, -1, 1) * FLIGHT.maxPitch + FLIGHT.glide
  s.pitch = approach(s.pitch, wantedPitch, 4, step)

  const climb = s.pitch / FLIGHT.maxPitch
  s.speed = approach(s.speed, FLIGHT.baseSpeed - 4 * climb, 1.5, step)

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

  const floor = Math.max(groundAt(s.x, s.z), 0.02) + FLIGHT.clearance
  if (s.y < floor) {
    s.y = floor
    if (s.pitch < 0.05) s.pitch = approach(s.pitch, 0.05, 8, step)
  }

  if (s.y > FLIGHT.ceiling) {
    s.y = FLIGHT.ceiling
    if (s.pitch > 0) s.pitch = approach(s.pitch, 0, 8, step)
  }

  s.roll = approach(s.roll, s.turnRate * 0.7, 6, step)
}
