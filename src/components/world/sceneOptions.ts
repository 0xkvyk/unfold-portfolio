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
  material: MaterialKind
}

export const DEFAULT_OPTIONS: SceneOptions = {
  shadows: true,
  basicShadows: false,
  freezeShadows: true,
  shadowMapSize: 2048,
  treesReceive: true,
  trees: true,
  mist: true,
  village: true,
  antialias: true,
  scale: 1,
  material: 'standard',
}

export function parseOptions(query: string): SceneOptions {
  const params = new URLSearchParams(query.toLowerCase())
  const scale = Number(params.get('scale'))
  const map = Number(params.get('shadowmap'))
  const material = params.get('material')

  return {
    shadows: !params.has('noshadow'),
    basicShadows: params.has('basic'),
    freezeShadows: !params.has('nofreeze'),
    shadowMapSize: map >= 256 && map <= 4096 ? map : 2048,
    treesReceive: !params.has('notreeshadow'),
    trees: !params.has('notrees'),
    mist: !params.has('nomist'),
    village: !params.has('novillage'),
    antialias: !params.has('noaa'),
    scale: scale >= 0.25 && scale <= 1.5 ? scale : 1,
    material: material === 'lambert' || material === 'basic' ? material : 'standard',
  }
}

export function wantsBenchmark(query: string) {
  return new URLSearchParams(query.toLowerCase()).has('bench')
}

const LIGHTER: SceneOptions = {
  ...DEFAULT_OPTIONS,
  material: 'lambert',
  shadowMapSize: 1024,
  treesReceive: false,
}

export const BENCH_CONFIGS: { label: string; options: SceneOptions }[] = [
  { label: 'Everything on', options: DEFAULT_OPTIONS },
  { label: 'Shadow map 1024', options: { ...DEFAULT_OPTIONS, shadowMapSize: 1024 } },
  { label: 'Trees do not receive shadows', options: { ...DEFAULT_OPTIONS, treesReceive: false } },
  { label: 'Lambert material', options: { ...DEFAULT_OPTIONS, material: 'lambert' } },
  { label: 'Lambert, no shadows', options: { ...DEFAULT_OPTIONS, material: 'lambert', shadows: false } },
  { label: 'Unlit, no shadows', options: { ...DEFAULT_OPTIONS, material: 'basic', shadows: false } },
  {
    label: 'Terrain only, unlit',
    options: { ...DEFAULT_OPTIONS, material: 'basic', shadows: false, trees: false, mist: false, village: false },
  },
  { label: 'Render scale 0.75', options: { ...DEFAULT_OPTIONS, scale: 0.75 } },
  { label: 'Lambert, 1024, trees no shadow', options: LIGHTER },
  { label: 'Same, render scale 0.75', options: { ...LIGHTER, scale: 0.75 } },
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
