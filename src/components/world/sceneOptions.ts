export type SceneOptions = {
  shadows: boolean
  basicShadows: boolean
  freezeShadows: boolean
  trees: boolean
  mist: boolean
  village: boolean
  antialias: boolean
  scale: number
}

export const DEFAULT_OPTIONS: SceneOptions = {
  shadows: true,
  basicShadows: false,
  freezeShadows: true,
  trees: true,
  mist: true,
  village: true,
  antialias: true,
  scale: 1,
}

export function parseOptions(query: string): SceneOptions {
  const params = new URLSearchParams(query.toLowerCase())
  const scale = Number(params.get('scale'))

  return {
    shadows: !params.has('noshadow'),
    basicShadows: params.has('basic'),
    freezeShadows: !params.has('nofreeze'),
    trees: !params.has('notrees'),
    mist: !params.has('nomist'),
    village: !params.has('novillage'),
    antialias: !params.has('noaa'),
    scale: scale >= 0.25 && scale <= 1.5 ? scale : 1,
  }
}

export function wantsBenchmark(query: string) {
  return new URLSearchParams(query.toLowerCase()).has('bench')
}

const BARE: SceneOptions = {
  ...DEFAULT_OPTIONS,
  shadows: false,
  trees: false,
  mist: false,
  antialias: false,
}

export const BENCH_CONFIGS: { label: string; options: SceneOptions }[] = [
  { label: 'Everything on', options: DEFAULT_OPTIONS },
  { label: 'Shadows redrawn every frame', options: { ...DEFAULT_OPTIONS, freezeShadows: false } },
  { label: 'No antialiasing', options: { ...DEFAULT_OPTIONS, antialias: false } },
  { label: 'No shadows', options: { ...DEFAULT_OPTIONS, shadows: false } },
  { label: 'No shadows, no trees', options: { ...DEFAULT_OPTIONS, shadows: false, trees: false } },
  { label: 'No shadows, trees or clouds', options: { ...DEFAULT_OPTIONS, shadows: false, trees: false, mist: false } },
  { label: 'Bare village (also no antialiasing)', options: BARE },
  { label: 'Terrain only', options: { ...BARE, village: false } },
  { label: 'Everything on, half resolution', options: { ...DEFAULT_OPTIONS, scale: 0.5 } },
  { label: 'Bare village, half resolution', options: { ...BARE, scale: 0.5 } },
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
    'Test'.padEnd(38) +
    'FPS'.padStart(5) +
    'avg ms'.padStart(9) +
    'worst'.padStart(8) +
    'draws'.padStart(7) +
    'tris'.padStart(8)

  const rows = results.map(
    (r, i) =>
      String(i + 1).padEnd(3) +
      BENCH_CONFIGS[i].label.padEnd(38) +
      r.fps.toFixed(0).padStart(5) +
      r.avgMs.toFixed(1).padStart(9) +
      r.worstMs.toFixed(0).padStart(8) +
      String(r.draws).padStart(7) +
      String(r.triangles).padStart(8)
  )

  return [head, ...rows]
}
