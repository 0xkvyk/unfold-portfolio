'use client'

import { useCallback, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import HallstattScene from './HallstattScene'
import { BENCH_CONFIGS, formatBenchLines, type Measurement } from './sceneOptions'

const WARM_UP_SECONDS = 3
const MEASURE_SECONDS = 4

function FrameTimer({ onDone }: { onDone: (measurement: Measurement) => void }) {
  const waited = useRef(0)
  const frames = useRef(0)
  const total = useRef(0)
  const worst = useRef(0)
  const finished = useRef(false)

  useFrame((state, delta) => {
    if (finished.current) return

    waited.current += delta
    if (waited.current < WARM_UP_SECONDS) return

    frames.current += 1
    total.current += delta
    worst.current = Math.max(worst.current, delta)

    if (total.current < MEASURE_SECONDS) return

    finished.current = true
    const render = state.gl.info.render

    onDone({
      fps: frames.current / total.current,
      avgMs: (total.current / frames.current) * 1000,
      worstMs: worst.current * 1000,
      draws: render.calls,
      triangles: render.triangles,
    })
  })

  return null
}

export default function Benchmark() {
  const [results, setResults] = useState<Measurement[]>([])
  const step = results.length
  const finished = step >= BENCH_CONFIGS.length

  const handleDone = useCallback((measurement: Measurement) => {
    setResults((previous) => [...previous, measurement])
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#F2EFE5' }}>
      {!finished && (
        <HallstattScene key={step} options={BENCH_CONFIGS[step].options}>
          <FrameTimer onDone={handleDone} />
        </HallstattScene>
      )}

      <div
        style={{
          position: 'absolute',
          left: 12,
          top: 12,
          zIndex: 10,
          padding: '10px 12px',
          borderRadius: 8,
          background: 'rgba(37, 61, 88, 0.92)',
          color: '#fff',
          font: '12px/1.5 ui-monospace, monospace',
          pointerEvents: 'none',
        }}
      >
        <div style={{ marginBottom: 6 }}>
          {finished
            ? `Done. Window ${window.innerWidth} x ${window.innerHeight}, pixel ratio ${window.devicePixelRatio}. Take a screenshot of this table.`
            : `Test ${step + 1} of ${BENCH_CONFIGS.length}: ${BENCH_CONFIGS[step].label}. Keep this tab in front and do not touch anything.`}
        </div>
        <pre style={{ margin: 0 }}>{formatBenchLines(results).join('\n')}</pre>
      </div>
    </div>
  )
}
