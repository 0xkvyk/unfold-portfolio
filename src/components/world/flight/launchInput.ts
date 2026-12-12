import type { BridgeState } from './flightBridge'
import { ZONES } from './zones'

export type KeyAction = { kind: 'close' } | { kind: 'select'; id: string } | { kind: 'press' } | null

export function keyAction(key: string, repeat: boolean, state: BridgeState): KeyAction {
  if (key === 'Escape') return state.openId || state.menuOpen ? { kind: 'close' } : null
  if (state.openId || state.menuOpen || state.phase !== 'ready') return null

  const number = Number(key)
  if (Number.isInteger(number) && number >= 1 && number <= ZONES.length) {
    return { kind: 'select', id: ZONES[number - 1].id }
  }

  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const at = ZONES.findIndex((zone) => zone.id === state.target)
    const step = key === 'ArrowRight' ? 1 : -1
    return { kind: 'select', id: ZONES[(at + step + ZONES.length * 2) % ZONES.length].id }
  }

  if (key === ' ' || key === 'Spacebar') return !repeat && state.target ? { kind: 'press' } : null

  return null
}

export function isSpace(key: string) {
  return key === ' ' || key === 'Spacebar'
}
