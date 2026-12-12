import { buildRoute, distanceAt, flightTime, routePose, type Route } from './routes'
import { LAUNCH, zoneById, type Spot, type Zone } from './zones'
import type { Command } from './flightBridge'

export type Mode = 'ready' | 'charging' | 'flying' | 'landed'

export type Machine = {
  mode: Mode
  zone: Zone | null
  route: Route | null
  time: number
  pull: number
  fold: number
  releasing: boolean
  pitch: number
  roll: number
}

export type Outcome = 'landed' | 'reset' | null

export type Frame = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number }

export const PULL_SECONDS = 0.8
export const MIN_PULL = 0.3
export const PULL_DISTANCE = 0.9

function approach(value: number, target: number, rate: number, dt: number) {
  return value + (target - value) * (1 - Math.exp(-rate * dt))
}

function ease(t: number) {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

export function createMachine(): Machine {
  return { mode: 'ready', zone: null, route: null, time: 0, pull: 0, fold: 0, releasing: false, pitch: 0.12, roll: 0 }
}

function reset(m: Machine) {
  m.mode = 'ready'
  m.zone = null
  m.route = null
  m.time = 0
  m.pull = 0
  m.fold = 0
  m.releasing = false
  m.pitch = 0.12
  m.roll = 0
}

function launch(m: Machine) {
  const route = m.zone ? buildRoute(m.zone) : null

  if (!route) {
    m.mode = 'ready'
    m.pull = 0
    m.releasing = false
    return
  }

  m.route = route
  m.time = 0
  m.mode = 'flying'
  m.releasing = false
}

export function stepMachine(m: Machine, dt: number, commands: Command[], target: string | null): Outcome {
  const step = Math.min(Math.max(dt, 0), 0.05)
  let outcome: Outcome = null

  for (const command of commands) {
    if (command === 'restart') {
      reset(m)
      outcome = 'reset'
    } else if (command === 'charge' && m.mode === 'ready' && target) {
      m.zone = zoneById(target)
      if (m.zone) {
        m.mode = 'charging'
        m.pull = 0
        m.releasing = false
      }
    } else if (command === 'release' && m.mode === 'charging') {
      m.releasing = true
    }
  }

  if (m.mode === 'ready') {
    m.fold = approach(m.fold, target ? 1 : 0, 3.2, step)
    m.pull = approach(m.pull, 0, 8, step)
  } else if (m.mode === 'charging') {
    m.fold = approach(m.fold, 1, 6, step)
    m.pull = Math.min(1, m.pull + step / PULL_SECONDS)
    if (m.releasing && m.pull >= MIN_PULL) launch(m)
  } else if (m.mode === 'flying' && m.route) {
    m.time += step
    m.fold = 1
    m.pull = approach(m.pull, 0, 14, step)

    if (m.time >= flightTime(m.route)) {
      m.time = flightTime(m.route)
      m.mode = 'landed'
      outcome = 'landed'
    }
  }

  return outcome
}

export function framePose(m: Machine): Frame {
  if (m.mode === 'landed' && m.route) {
    const end = routePose(m.route, m.route.length)
    return { x: end.x, y: end.y, z: end.z, yaw: end.yaw, pitch: 0, roll: 0 }
  }

  if (m.mode === 'flying' && m.route) {
    const p = routePose(m.route, distanceAt(m.route, m.time))
    return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, roll: p.roll }
  }

  const back = PULL_DISTANCE * ease(m.pull)
  return { x: LAUNCH.x, y: LAUNCH.y, z: LAUNCH.z + back, yaw: LAUNCH.yaw, pitch: 0.12 + 0.12 * m.pull, roll: 0 }
}

export function smoothAngles(m: Machine, frame: Frame, dt: number) {
  const step = Math.min(Math.max(dt, 0), 0.05)
  m.pitch = approach(m.pitch, frame.pitch, 7, step)
  m.roll = approach(m.roll, frame.roll, 3.5, step)
  return { ...frame, pitch: m.pitch, roll: m.roll }
}

export function progressOf(m: Machine) {
  if (!m.route) return 0
  return Math.min(1, distanceAt(m.route, m.time) / m.route.length)
}

export type View = { pos: Spot; look: Spot }

export const OVERVIEW: View = {
  pos: { x: LAUNCH.x + 1.5, y: LAUNCH.y + 5.4, z: LAUNCH.z + 10.5 },
  look: { x: 0, y: 4.2, z: -6 },
}

export function cameraGoal(m: Machine, frame: Frame): { view: View; rate: number } {
  if (m.mode === 'landed' && m.zone) return { view: m.zone.view, rate: 2.2 }

  if (m.mode === 'flying') {
    const fx = Math.sin(frame.yaw)
    const fz = Math.cos(frame.yaw)

    return {
      view: {
        pos: { x: frame.x - fx * 6.2, y: frame.y + 2.4, z: frame.z - fz * 6.2 },
        look: { x: frame.x + fx * 5, y: frame.y - 0.3, z: frame.z + fz * 5 },
      },
      rate: 3.2,
    }
  }

  return { view: OVERVIEW, rate: 2.4 }
}
