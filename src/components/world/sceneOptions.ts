export type MaterialKind = 'standard' | 'lambert' | 'basic'

export type SceneOptions = {
  shadows: boolean
  basicShadows: boolean
  freezeShadows: boolean
  shadowMapSize: number
  treesReceive: boolean
  trees: boolean
  mist: boolean
  village: boolean
  antialias: boolean
  scale: number
  adaptive: boolean
  fly: boolean
  material: MaterialKind
}

export const DEFAULT_OPTIONS: SceneOptions = {
  shadows: false,
  basicShadows: false,
  freezeShadows: true,
  shadowMapSize: 2048,
  treesReceive: true,
  trees: true,
  mist: true,
  village: true,
  antialias: true,
  scale: 1,
  adaptive: true,
  fly: false,
  material: 'lambert',
}

export function parseOptions(query: string): SceneOptions {
  const params = new URLSearchParams(query.toLowerCase())
  const scale = Number(params.get('scale'))
  const map = Number(params.get('shadowmap'))
  const material = params.get('material')
  const fixedScale = scale >= 0.25 && scale <= 1.5

  return {
    shadows: params.has('shadows'),
    basicShadows: params.has('basic'),
    freezeShadows: !params.has('nofreeze'),
    shadowMapSize: map >= 256 && map <= 4096 ? map : 2048,
    treesReceive: !params.has('notreeshadow'),
    trees: !params.has('notrees'),
    mist: !params.has('nomist'),
    village: !params.has('novillage'),
    antialias: !params.has('noaa'),
    scale: fixedScale ? scale : 1,
    adaptive: !params.has('noadaptive') && !fixedScale,
    fly: !params.has('orbit'),
    material: material === 'standard' || material === 'basic' ? material : 'lambert',
  }
}

export function wantsBenchmark(query: string) {
  return new URLSearchParams(query.toLowerCase()).has('bench')
}

const STEADY: SceneOptions = { ...DEFAULT_OPTIONS, adaptive: false }
const OLD_LOOK: SceneOptions = { ...STEADY, material: 'standard', shadows: true }

export const BENCH_CONFIGS: { label: string; options: SceneOptions }[] = [
  { label: 'New default', options: STEADY },
  { label: 'Old look (shadows, standard)', options: OLD_LOOK },
  { label: 'New default, again', options: STEADY },
  { label: 'New default, scale 0.75', options: { ...STEADY, scale: 0.75 } },
  { label: 'New default, scale 0.5', options: { ...STEADY, scale: 0.5 } },
  { label: 'Old look, again', options: OLD_LOOK },
]

export type Measurement = {
  fps: number
  avgMs: number
  worstMs: number
  draws: number
  triangles: number
}

export function formatBenchLines(results: Measurement[]) {
  const head =
    '#  ' +
    'Test'.padEnd(34) +
    'FPS'.padStart(5) +
    'avg ms'.padStart(9) +
    'worst'.padStart(8) +
    'draws'.padStart(7) +
    'tris'.padStart(8)

  const rows = results.map(
    (r, i) =>
      String(i + 1).padEnd(3) +
      BENCH_CONFIGS[i].label.padEnd(34) +
      r.fps.toFixed(0).padStart(5) +
      r.avgMs.toFixed(1).padStart(9) +
      r.worstMs.toFixed(0).padStart(8) +
      String(r.draws).padStart(7) +
      String(r.triangles).padStart(8)
  )

  return [head, ...rows]
}
