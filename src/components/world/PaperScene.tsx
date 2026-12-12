'use client'

import { useMemo, useSyncExternalStore } from 'react'
import Benchmark from './Benchmark'
import HallstattScene from './HallstattScene'
import PortfolioOverlay from '../PortfolioOverlay'
import { parseOptions, wantsBenchmark } from './sceneOptions'

function subscribe() {
  return () => {}
}

function readQuery() {
  return window.location.search
}

function readQueryOnServer() {
  return ''
}

export default function PaperScene() {
  const query = useSyncExternalStore(subscribe, readQuery, readQueryOnServer)
  const options = useMemo(() => parseOptions(query), [query])

  if (wantsBenchmark(query)) return <Benchmark />

  return (
    <>
      <HallstattScene key={query} options={options} />
      {options.fly && <PortfolioOverlay />}
    </>
  )
}
