'use client'

import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

const PAPER = {
  background: '#F2EFE5',
  ground: '#EAE3D6',
  building: '#FFFDF7',
  shadow: '#D9CDB8',
}

export default function PaperScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [5.5, 5, 7],
        fov: 35,
        near: 0.1,
        far: 100,
      }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={[PAPER.background]} />

      <ambientLight intensity={1.1} />

      <directionalLight
        position={[-4, 9, 6]}
        intensity={2}
        color="#FFF1D6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0002}
        shadow-radius={4}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial
          color={PAPER.ground}
          roughness={1}
          metalness={0}
        />
      </mesh>

      <mesh
        position={[0, 1, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.6, 2, 1.6]} />
        <meshStandardMaterial
          color={PAPER.building}
          roughness={1}
          metalness={0}
        />
      </mesh>

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={4}
        maxDistance={15}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.5}
      />
    </Canvas>
  )
}
