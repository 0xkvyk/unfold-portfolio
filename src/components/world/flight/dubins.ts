export type Pose2 = { x: number; z: number; yaw: number }

type Kind = 'L' | 'S' | 'R'
type Candidate = { kinds: [Kind, Kind, Kind]; lengths: [number, number, number]; total: number }

const TWO_PI = Math.PI * 2

function mod2pi(angle: number) {
  const a = angle % TWO_PI
  return a < 0 ? a + TWO_PI : a
}

function toMath(p: Pose2) {
  return { x: p.x, y: -p.z, th: Math.atan2(-Math.cos(p.yaw), Math.sin(p.yaw)) }
}

function candidates(from: Pose2, to: Pose2, rho: number): Candidate[] {
  const q0 = toMath(from)
  const q1 = toMath(to)
  const dx = q1.x - q0.x
  const dy = q1.y - q0.y
  const d = Math.hypot(dx, dy) / rho
  const theta = mod2pi(Math.atan2(dy, dx))
  const a = mod2pi(q0.th - theta)
  const b = mod2pi(q1.th - theta)
  const sa = Math.sin(a)
  const sb = Math.sin(b)
  const ca = Math.cos(a)
  const cb = Math.cos(b)
  const cab = Math.cos(a - b)
  const found: Candidate[] = []

  const add = (kinds: [Kind, Kind, Kind], t: number, p: number, q: number) => {
    found.push({ kinds, lengths: [t * rho, p * rho, q * rho], total: (t + p + q) * rho })
  }

  let p2 = 2 + d * d - 2 * cab + 2 * d * (sa - sb)
  if (p2 >= 0) {
    const t1 = Math.atan2(cb - ca, d + sa - sb)
    add(['L', 'S', 'L'], mod2pi(-a + t1), Math.sqrt(p2), mod2pi(b - t1))
  }

  p2 = 2 + d * d - 2 * cab + 2 * d * (sb - sa)
  if (p2 >= 0) {
    const t1 = Math.atan2(ca - cb, d - sa + sb)
    add(['R', 'S', 'R'], mod2pi(a - t1), Math.sqrt(p2), mod2pi(-b + t1))
  }

  p2 = -2 + d * d + 2 * cab + 2 * d * (sa + sb)
  if (p2 >= 0) {
    const p = Math.sqrt(p2)
    const t0 = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p)
    add(['L', 'S', 'R'], mod2pi(-a + t0), p, mod2pi(-b + t0))
  }

  p2 = -2 + d * d + 2 * cab - 2 * d * (sa + sb)
  if (p2 >= 0) {
    const p = Math.sqrt(p2)
    const t0 = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p)
    add(['R', 'S', 'L'], mod2pi(a - t0), p, mod2pi(b - t0))
  }

  return found
}

export function dubinsPoints(from: Pose2, to: Pose2, rho: number, step: number): [number, number][] {
  const all = candidates(from, to, rho)
  if (!all.length) return []

  const best = all.reduce((a, c) => (c.total < a.total ? c : a))
  const start = toMath(from)
  let x = start.x
  let y = start.y
  let th = start.th
  const points: [number, number][] = [[x, -y]]

  best.kinds.forEach((kind, i) => {
    const length = best.lengths[i]
    const x0 = x
    const y0 = y
    const th0 = th

    for (let s = step; s < length + step * 0.5; s += step) {
      const l = Math.min(s, length)
      let nx: number
      let ny: number

      if (kind === 'S') {
        nx = x0 + l * Math.cos(th0)
        ny = y0 + l * Math.sin(th0)
      } else if (kind === 'L') {
        nx = x0 + rho * (Math.sin(th0 + l / rho) - Math.sin(th0))
        ny = y0 - rho * (Math.cos(th0 + l / rho) - Math.cos(th0))
      } else {
        nx = x0 - rho * (Math.sin(th0 - l / rho) - Math.sin(th0))
        ny = y0 + rho * (Math.cos(th0 - l / rho) - Math.cos(th0))
      }

      points.push([nx, -ny])
      if (l >= length) break
    }

    const last = points[points.length - 1]
    x = last[0]
    y = -last[1]
    th = kind === 'S' ? th0 : th0 + (kind === 'L' ? 1 : -1) * (length / rho)
  })

  return points
}
