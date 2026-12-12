'use client'

import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { SceneOptions } from './sceneOptions'
import HallstattLandscape from './hallstatt/HallstattLandscape'
import VillageHouses from './hallstatt/VillageHouses'
import Church from './hallstatt/Church'
import Harbour from './hallstatt/Harbour'
import Trees from './hallstatt/Trees'
import Mist from './hallstatt/Mist'
import FreezeShadows from './FreezeShadows'

export default function HallstattScene({
  options,
  children,
}: {
  options: SceneOptions
  children?: ReactNode
}) {
  const shadowType = options.shadows ? (options.basicShadows ? 'basic' : 'percentage') : false

  return (
    <Canvas
      shadows={shadowType}
      dpr={options.scale === 1 ? [1, 1.5] : options.scale}
      camera={{ position: [46, 32, 58], fov: 35, near: 0.1, far: 250 }}
      gl={{ antialias: options.antialias, powerPreference: 'high-performance' }}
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
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {options.shadows && options.freezeShadows && <FreezeShadows />}

      <HallstattLandscape />
      {options.village && (
        <>
          <VillageHouses />
          <Church />
          <Harbour />
        </>
      )}
      {options.trees && <Trees />}
      {options.mist && <Mist />}

      {children}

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
