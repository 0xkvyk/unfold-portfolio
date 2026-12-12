export type Phase = 'ready' | 'charging' | 'flying' | 'landed'
export type Command = 'charge' | 'release' | 'restart'

export type BridgeState = {
  phase: Phase
  target: string | null
  openId: string | null
  menuOpen: boolean
  progress: number
}

const START: BridgeState = {
  phase: 'ready',
  target: null,
  openId: null,
  menuOpen: false,
  progress: 0,
}

export const live = { pull: 0, fold: 0 }

let state: BridgeState = START
let queue: Command[] = []
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

export function getBridge() {
  return state
}

export function subscribeBridge(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function patchBridge(patch: Partial<BridgeState>) {
  const next = { ...state, ...patch }
  const keys = Object.keys(patch) as (keyof BridgeState)[]
  if (!keys.some((key) => state[key] !== next[key])) return

  state = next
  notify()
}

export function resetBridge() {
  state = START
  queue = []
  live.pull = 0
  live.fold = 0
  notify()
}

export function sendCommand(command: Command) {
  queue.push(command)
}

export function takeCommands() {
  const taken = queue
  queue = []
  return taken
}

export function selectTarget(id: string) {
  if (state.phase !== 'ready') return
  patchBridge({ target: id })
}

export function openSection(id: string) {
  patchBridge({ openId: id, menuOpen: false })
}

export function closePanels() {
  patchBridge({ openId: null, menuOpen: false })
}

export function toggleMenu() {
  patchBridge({ menuOpen: !state.menuOpen, openId: null })
}
