'use client';
import { useRef } from 'react';
import * as THREE from 'three';
import type { CubeColor } from '@/types/cube';
import { COLOR_HEX } from '@/lib/cube/cubeUtils';

interface CubieFaceColors {
  px: CubeColor | null; // +x (R)
  nx: CubeColor | null; // -x (L)
  py: CubeColor | null; // +y (U)
  ny: CubeColor | null; // -y (D)
  pz: CubeColor | null; // +z (F)
  nz: CubeColor | null; // -z (B)
}

interface CubieMeshProps {
  position: [number, number, number];
  faceColors: CubieFaceColors;
  size?: number;
}

const STICKER_OFFSET = 0.501;
const STICKER_SIZE = 0.85;

export function CubieMesh({ position, faceColors, size = 0.95 }: CubieMeshProps) {
  return (
    <group position={position}>
      {/* Core black cubie */}
      <mesh>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color="#111111" />
      </mesh>

      {/* Stickers — one thin plane per visible face */}
      {faceColors.px && (
        <mesh position={[STICKER_OFFSET, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.px]} />
        </mesh>
      )}
      {faceColors.nx && (
        <mesh position={[-STICKER_OFFSET, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.nx]} />
        </mesh>
      )}
      {faceColors.py && (
        <mesh position={[0, STICKER_OFFSET, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.py]} />
        </mesh>
      )}
      {faceColors.ny && (
        <mesh position={[0, -STICKER_OFFSET, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.ny]} />
        </mesh>
      )}
      {faceColors.pz && (
        <mesh position={[0, 0, STICKER_OFFSET]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.pz]} />
        </mesh>
      )}
      {faceColors.nz && (
        <mesh position={[0, 0, -STICKER_OFFSET]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[STICKER_SIZE, STICKER_SIZE]} />
          <meshStandardMaterial color={COLOR_HEX[faceColors.nz]} />
        </mesh>
      )}
    </group>
  );
}
