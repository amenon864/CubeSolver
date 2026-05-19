'use client';
import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { CubeMesh } from './CubeMesh';
import { useCubeStore } from '@/stores/cubeStore';

function Lighting() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} castShadow />
      <directionalLight position={[-5, -5, -5]} intensity={0.3} />
    </>
  );
}

interface CubeSceneProps {
  className?: string;
}

export function CubeScene({ className }: CubeSceneProps) {
  const currentState = useCubeStore((s) => s.currentState);

  return (
    <div className={className} style={{ background: '#111' }}>
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[4, 4, 4]} fov={45} />
        <Lighting />
        <Suspense fallback={null}>
          <CubeMesh state={currentState} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={4}
          maxDistance={10}
          autoRotate={false}
        />
      </Canvas>
    </div>
  );
}
