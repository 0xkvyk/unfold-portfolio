'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

const GROUND_PAPER = '#F4F1EA'
const BUILDING_PAPER = '#FBFAF6'

export default function PaperScene() {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [6, 5, 8], fov: 40 }}>
      <color attach="background" args={['#E9EEF0']} />

      <ambientLight intensity={0.6} />
      <directionalLight
        position={[5, 8, 3]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color={GROUND_PAPER} roughness={1} />
      </mesh>

      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 2, 1.6]} />
        <meshStandardMaterial color={BUILDING_PAPER} roughness={0.95} />
      </mesh>

      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  )
}
