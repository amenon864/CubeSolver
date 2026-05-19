'use client';
import type { ReactElement } from 'react';
import type { CubeState, CubeColor } from '@/types/cube';
import { CubieMesh } from './CubieMesh';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

interface CubeMeshProps {
  state: CubeState;
}

// Map from (x, y, z) cubie grid position to sticker face colors
// Convention: y=+1 is U, y=-1 is D, x=+1 is R, x=-1 is L, z=+1 is F, z=-1 is B
// Sticker index in state array: face * 9 + row * 3 + col
// Face sticker layout (row 0=top, col 0=left, viewed from outside):
//   U: y=+1 layer, viewed from above  — row maps to -z, col maps to +x
//   D: y=-1 layer, viewed from below  — row maps to +z, col maps to +x
//   F: z=+1 layer, viewed from front  — row maps to -y, col maps to +x
//   B: z=-1 layer, viewed from behind — row maps to -y, col maps to -x
//   R: x=+1 layer, viewed from right  — row maps to -y, col maps to -z
//   L: x=-1 layer, viewed from left   — row maps to -y, col maps to +z

function getStickerIndex(face: keyof typeof FACE_OFFSET, row: number, col: number): number {
  return FACE_OFFSET[face] + row * 3 + col;
}

// Get face color for a specific cubie face
function getCubieFaceColor(
  state: CubeState,
  cx: number, cy: number, cz: number,
  face: 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz',
): CubeColor | null {
  // Each cubie is at grid position (cx, cy, cz) where values are -1, 0, or 1
  switch (face) {
    case 'py': { // U face sticker on this cubie (cy must be +1)
      if (cy !== 1) return null;
      const row = cz === 1 ? 2 : cz === 0 ? 1 : 0; // front row = bottom of U face
      const col = cx === -1 ? 0 : cx === 0 ? 1 : 2;
      // U face: row 0 = back (z=-1), row 2 = front (z=+1)
      const r = cz === -1 ? 0 : cz === 0 ? 1 : 2;
      const c = cx === -1 ? 0 : cx === 0 ? 1 : 2;
      return state[getStickerIndex('U', r, c)];
    }
    case 'ny': { // D face sticker (cy must be -1)
      if (cy !== -1) return null;
      const r = cz === 1 ? 0 : cz === 0 ? 1 : 2;
      const c = cx === -1 ? 0 : cx === 0 ? 1 : 2;
      return state[getStickerIndex('D', r, c)];
    }
    case 'pz': { // F face sticker (cz must be +1)
      if (cz !== 1) return null;
      const r = cy === 1 ? 0 : cy === 0 ? 1 : 2;
      const c = cx === -1 ? 0 : cx === 0 ? 1 : 2;
      return state[getStickerIndex('F', r, c)];
    }
    case 'nz': { // B face sticker (cz must be -1)
      if (cz !== -1) return null;
      const r = cy === 1 ? 0 : cy === 0 ? 1 : 2;
      const c = cx === 1 ? 0 : cx === 0 ? 1 : 2; // B is mirrored horizontally
      return state[getStickerIndex('B', r, c)];
    }
    case 'px': { // R face sticker (cx must be +1)
      if (cx !== 1) return null;
      const r = cy === 1 ? 0 : cy === 0 ? 1 : 2;
      const c = cz === 1 ? 0 : cz === 0 ? 1 : 2; // R: col 0 = front
      return state[getStickerIndex('R', r, c)];
    }
    case 'nx': { // L face sticker (cx must be -1)
      if (cx !== -1) return null;
      const r = cy === 1 ? 0 : cy === 0 ? 1 : 2;
      const c = cz === -1 ? 0 : cz === 0 ? 1 : 2; // L: col 0 = back
      return state[getStickerIndex('L', r, c)];
    }
  }
}

export function CubeMesh({ state }: CubeMeshProps) {
  const cubies: ReactElement[] = [];

  for (let cx = -1; cx <= 1; cx++) {
    for (let cy = -1; cy <= 1; cy++) {
      for (let cz = -1; cz <= 1; cz++) {
        // Skip the center cubie (not visible)
        if (cx === 0 && cy === 0 && cz === 0) continue;

        const faceColors = {
          px: getCubieFaceColor(state, cx, cy, cz, 'px'),
          nx: getCubieFaceColor(state, cx, cy, cz, 'nx'),
          py: getCubieFaceColor(state, cx, cy, cz, 'py'),
          ny: getCubieFaceColor(state, cx, cy, cz, 'ny'),
          pz: getCubieFaceColor(state, cx, cy, cz, 'pz'),
          nz: getCubieFaceColor(state, cx, cy, cz, 'nz'),
        };

        cubies.push(
          <CubieMesh
            key={`${cx},${cy},${cz}`}
            position={[cx, cy, cz]}
            faceColors={faceColors}
          />
        );
      }
    }
  }

  return <group>{cubies}</group>;
}
