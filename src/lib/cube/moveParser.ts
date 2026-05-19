import type { CubeState, MoveNotation } from '@/types/cube';
import { BASE_MOVES, applyMove, MOVE_PERMS } from './CubeState';

// Given two cube states, infer which single move was made (if any).
// Returns null if no single move accounts for the diff.
export function inferMove(before: CubeState, after: CubeState): MoveNotation | null {
  for (const move of BASE_MOVES) {
    const predicted = applyMove(before, move);
    if (statesEqual(predicted, after)) return move;
  }
  return null;
}

export function statesEqual(a: CubeState, b: CubeState): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// Count how many stickers differ between two states
export function stateDiff(a: CubeState, b: CubeState): number {
  let count = 0;
  for (let i = 0; i < 54; i++) {
    if (a[i] !== b[i]) count++;
  }
  return count;
}
