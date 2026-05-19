import * as THREE from 'three';
import type { MoveNotation, FaceName } from '@/types/cube';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

export interface SliceInfo {
  axis: 'x' | 'y' | 'z';
  layer: -1 | 0 | 1;
  direction: 1 | -1; // 1 = CW from positive axis, -1 = CCW
  double: boolean;
}

// Map each move to its slice rotation info
export const MOVE_SLICE: Record<string, SliceInfo> = {
  'U':  { axis: 'y', layer:  1, direction:  1, double: false },
  "U'": { axis: 'y', layer:  1, direction: -1, double: false },
  'U2': { axis: 'y', layer:  1, direction:  1, double: true  },
  'D':  { axis: 'y', layer: -1, direction: -1, double: false },
  "D'": { axis: 'y', layer: -1, direction:  1, double: false },
  'D2': { axis: 'y', layer: -1, direction: -1, double: true  },
  'R':  { axis: 'x', layer:  1, direction:  1, double: false },
  "R'": { axis: 'x', layer:  1, direction: -1, double: false },
  'R2': { axis: 'x', layer:  1, direction:  1, double: true  },
  'L':  { axis: 'x', layer: -1, direction: -1, double: false },
  "L'": { axis: 'x', layer: -1, direction:  1, double: false },
  'L2': { axis: 'x', layer: -1, direction: -1, double: true  },
  'F':  { axis: 'z', layer:  1, direction:  1, double: false },
  "F'": { axis: 'z', layer:  1, direction: -1, double: false },
  'F2': { axis: 'z', layer:  1, direction:  1, double: true  },
  'B':  { axis: 'z', layer: -1, direction: -1, double: false },
  "B'": { axis: 'z', layer: -1, direction:  1, double: false },
  'B2': { axis: 'z', layer: -1, direction: -1, double: true  },
};

// Get the cubies that belong to a given slice
export function getCubiesInSlice(
  cubiePositions: THREE.Vector3[],
  slice: SliceInfo,
): number[] {
  const indices: number[] = [];
  cubiePositions.forEach((pos, i) => {
    const val = slice.axis === 'x' ? pos.x : slice.axis === 'y' ? pos.y : pos.z;
    if (Math.round(val) === slice.layer) indices.push(i);
  });
  return indices;
}

// Lerp angle for animation
export function lerpAngle(current: number, target: number, t: number): number {
  return current + (target - current) * t;
}

export const ANIMATION_DURATION = 0.25; // seconds
