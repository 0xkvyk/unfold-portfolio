'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import HallstattLandscape from './hallstatt/HallstattLandscape'
import VillageHouses from './hallstatt/VillageHouses'
import Church from './hallstatt/Church'
import Harbour from './hallstatt/Harbour'
import Trees from './hallstatt/Trees'
import Mist from './hallstatt/Mist'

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

  const options = useMemo(() => {
    const params = new URLSearchParams(query)
    return {
      shadows: !params.has('noshadow'),
      trees: !params.has('notrees'),
      mist: !params.has('nomist'),
    }
  }, [query])

  return (
    <Canvas
      key={query}
      shadows={options.shadows}
      dpr={[1, 1.5]}
      camera={{ position: [46, 32, 58], fov: 35, near: 0.1, far: 250 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#F2EFE5']} />

      <ambientLight intensity={1.1} />

      <directionalLight
        position={[-22, 42, 26]}
        intensity={2}
        color="#FFF1D6"
        castShadow={options.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-bias={-0.0002}
      />

      <HallstattLandscape />
      <VillageHouses />
      <Church />
      <Harbour />
      {options.trees && <Trees />}
      {options.mist && <Mist />}

      <OrbitControls
        makeDefault
        target={[0, 4, -6]}
        enablePan={false}
        minDistance={12}
        maxDistance={110}
        maxPolarAngle={Math.PI / 2.2}
      />
    </Canvas>
  )
}
