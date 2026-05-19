import type { CubeColor, CubeState, FaceName } from '@/types/cube';
import { FACE_OFFSET, getFaceColors } from './CubeState';

export { getFaceColors };

export function getFaceCenter(state: CubeState, face: FaceName): CubeColor {
  return state[FACE_OFFSET[face] + 4];
}

// Get the sticker at a specific face + position (0-8, row-major)
export function getSticker(state: CubeState, face: FaceName, pos: number): CubeColor {
  return state[FACE_OFFSET[face] + pos];
}

// Check if a given face is fully solved (all 9 stickers match center)
export function isFaceSolved(state: CubeState, face: FaceName): boolean {
  const base = FACE_OFFSET[face];
  const center = state[base + 4];
  for (let i = 0; i < 9; i++) {
    if (state[base + i] !== center) return false;
  }
  return true;
}

// Color to display hex color for UI
export const COLOR_HEX: Record<CubeColor, string> = {
  W: '#ffffff',
  R: '#dc2626',
  G: '#16a34a',
  Y: '#facc15',
  O: '#f97316',
  B: '#2563eb',
};

export const COLOR_NAMES: Record<CubeColor, string> = {
  W: 'White',
  R: 'Red',
  G: 'Green',
  Y: 'Yellow',
  O: 'Orange',
  B: 'Blue',
};

export const FACE_DISPLAY_NAMES: Record<FaceName, string> = {
  U: 'Top (U)',
  R: 'Right (R)',
  F: 'Front (F)',
  D: 'Bottom (D)',
  L: 'Left (L)',
  B: 'Back (B)',
};

// The order in which we scan faces during setup
export const SCAN_ORDER: FaceName[] = ['U', 'R', 'F', 'D', 'L', 'B'];
