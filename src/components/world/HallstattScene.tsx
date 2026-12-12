'use client'

import { useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { SceneOptions } from './sceneOptions'
import { MaterialContext } from './PaperMaterial'
import HallstattLandscape from './hallstatt/HallstattLandscape'
import VillageHouses from './hallstatt/VillageHouses'
import TallBuilding from './hallstatt/TallBuilding'
import Church from './hallstatt/Church'
import Harbour from './hallstatt/Harbour'
import Trees from './hallstatt/Trees'
import Mist from './hallstatt/Mist'
import FreezeShadows from './FreezeShadows'
import AdaptiveResolution from './AdaptiveResolution'
import LaunchMode from './flight/LaunchMode'
import Launchpad from './flight/Launchpad'
import Decks from './flight/Decks'

const AUTO_DPR: [number, number] = [1, 1.5]

export function SceneContents({
  options,
  children,
}: {
  options: SceneOptions
  children?: ReactNode
}) {
  return (
    <MaterialContext.Provider value={options.material}>
      <color attach="background" args={['#F2EFE5']} />

      <ambientLight intensity={1.1} />

      <directionalLight
        position={[-22, 42, 26]}
        intensity={2}
        color="#FFF1D6"
        castShadow={options.shadows}
        shadow-mapSize={[options.shadowMapSize, options.shadowMapSize]}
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
          <TallBuilding />
          <Church />
          <Harbour />
        </>
      )}
      {options.trees && <Trees receive={options.treesReceive} />}
      {options.mist && <Mist />}
      {options.fly && (
        <>
          <Launchpad />
          <Decks />
        </>
      )}

      {children}
    </MaterialContext.Provider>
  )
}

export default function HallstattScene({
  options,
  children,
}: {
  options: SceneOptions
  children?: ReactNode
}) {
  const [adaptiveDpr, setAdaptiveDpr] = useState<number | null>(null)
  const shadowType = options.shadows ? (options.basicShadows ? 'basic' : 'percentage') : false
  const dpr = options.scale !== 1 ? options.scale : (adaptiveDpr ?? AUTO_DPR)

  return (
    <Canvas
      shadows={shadowType}
      dpr={dpr}
      camera={{ position: [46, 32, 58], fov: 35, near: 0.1, far: 250 }}
      gl={{ antialias: options.antialias, powerPreference: 'high-performance' }}
    >
      <SceneContents options={options}>{children}</SceneContents>
      {options.adaptive && <AdaptiveResolution onChange={setAdaptiveDpr} />}

      {options.fly ? (
        <LaunchMode />
      ) : (
        <OrbitControls
          makeDefault
          target={[0, 4, -6]}
          enablePan={false}
          minDistance={12}
          maxDistance={110}
          maxPolarAngle={Math.PI / 2.2}
        />
      )}
    </Canvas>
  )
}
