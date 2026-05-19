import type { CubeState, CubeColor } from '@/types/cube';
import type { MethodDetectionResult, PhaseScore, CFOPPhase } from '@/types/method';
import type { RecognizerInput } from './types';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

// CFOP phases: CrossBottom → F2L (4 pairs) → OLL → PLL

// Check if the bottom cross is solved
// Bottom cross: D center + 4 edge pieces on D face (positions 1,3,5,7) match D center color
// AND those edges' second sticker matches adjacent face center
function isCrossComplete(state: CubeState): boolean {
  const dCenter = state[FACE_OFFSET.D + 4]; // should be Yellow
  // D face edge positions: top=1, left=3, right=5, bottom=7
  if (state[FACE_OFFSET.D + 1] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 3] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 5] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 7] !== dCenter) return false;

  // Check that the adjacent faces' bottom-edge sticker matches that face's center
  // F face: position 7 (bottom center of F face) should match F center
  if (state[FACE_OFFSET.F + 7] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.R + 7] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.B + 7] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.L + 7] !== state[FACE_OFFSET.L + 4]) return false;
  return true;
}

// Count solved F2L pairs (0-4)
// F2L pair: a corner on D face in the right position + its paired edge
function countF2LPairsSolved(state: CubeState): number {
  let count = 0;

  // FR pair: D face corner at position 5 (DR front-right) + FR edge
  if (checkF2LSlot(state, 'FR')) count++;
  if (checkF2LSlot(state, 'FL')) count++;
  if (checkF2LSlot(state, 'BR')) count++;
  if (checkF2LSlot(state, 'BL')) count++;
  return count;
}

type F2LSlot = 'FR' | 'FL' | 'BR' | 'BL';

function checkF2LSlot(state: CubeState, slot: F2LSlot): boolean {
  const dCenter = state[FACE_OFFSET.D + 4];
  // Each slot: check corner and edge are in correct position and orientation
  // FR slot: corner at D[2], edge at F[5] + R[3]
  // Using simplified check: the 3 corner stickers and 2 edge stickers all match their face centers
  switch (slot) {
    case 'FR':
      return (
        state[FACE_OFFSET.D + 2] === dCenter &&
        state[FACE_OFFSET.F + 8] === state[FACE_OFFSET.F + 4] &&
        state[FACE_OFFSET.R + 6] === state[FACE_OFFSET.R + 4] &&
        state[FACE_OFFSET.F + 5] === state[FACE_OFFSET.F + 4] &&
        state[FACE_OFFSET.R + 3] === state[FACE_OFFSET.R + 4]
      );
    case 'FL':
      return (
        state[FACE_OFFSET.D + 0] === dCenter &&
        state[FACE_OFFSET.F + 6] === state[FACE_OFFSET.F + 4] &&
        state[FACE_OFFSET.L + 8] === state[FACE_OFFSET.L + 4] &&
        state[FACE_OFFSET.F + 3] === state[FACE_OFFSET.F + 4] &&
        state[FACE_OFFSET.L + 5] === state[FACE_OFFSET.L + 4]
      );
    case 'BR':
      return (
        state[FACE_OFFSET.D + 8] === dCenter &&
        state[FACE_OFFSET.R + 8] === state[FACE_OFFSET.R + 4] &&
        state[FACE_OFFSET.B + 6] === state[FACE_OFFSET.B + 4] &&
        state[FACE_OFFSET.R + 5] === state[FACE_OFFSET.R + 4] &&
        state[FACE_OFFSET.B + 3] === state[FACE_OFFSET.B + 4]
      );
    case 'BL':
      return (
        state[FACE_OFFSET.D + 6] === dCenter &&
        state[FACE_OFFSET.L + 6] === state[FACE_OFFSET.L + 4] &&
        state[FACE_OFFSET.B + 8] === state[FACE_OFFSET.B + 4] &&
        state[FACE_OFFSET.L + 3] === state[FACE_OFFSET.L + 4] &&
        state[FACE_OFFSET.B + 5] === state[FACE_OFFSET.B + 4]
      );
  }
}

// OLL complete: all U face stickers are the same color (U center color)
function isOLLComplete(state: CubeState): boolean {
  const uCenter = state[FACE_OFFSET.U + 4];
  for (let i = 0; i < 9; i++) {
    if (state[FACE_OFFSET.U + i] !== uCenter) return false;
  }
  return true;
}

// PLL complete: entire cube solved
function isPLLComplete(state: CubeState): boolean {
  for (let face = 0; face < 6; face++) {
    const base = face * 9;
    const center = state[base + 4];
    for (let i = 0; i < 9; i++) {
      if (state[base + i] !== center) return false;
    }
  }
  return true;
}

export function cfopRecognize(input: RecognizerInput): MethodDetectionResult {
  const { currentState, moveHistory, elapsedMs } = input;
  const phaseScores: PhaseScore[] = [];

  const crossDone = isCrossComplete(currentState);
  const f2lPairs = countF2LPairsSolved(currentState);
  const ollDone = isOLLComplete(currentState);
  const pllDone = isPLLComplete(currentState);

  // Cross phase
  phaseScores.push({
    method: 'CFOP', phase: 'CrossBottom',
    confidence: crossDone ? 1.0 : 0.3,
    completed: crossDone,
    moveCount: Math.min(moveHistory.length, 12),
    durationMs: elapsedMs * 0.15,
  });

  // F2L phase
  phaseScores.push({
    method: 'CFOP', phase: 'F2L',
    confidence: crossDone ? (f2lPairs / 4) * 0.9 + 0.1 : 0.1,
    completed: f2lPairs === 4,
    moveCount: f2lPairs * 8,
    durationMs: elapsedMs * 0.5,
  });

  // OLL phase
  phaseScores.push({
    method: 'CFOP', phase: 'OLL',
    confidence: f2lPairs === 4 ? (ollDone ? 1.0 : 0.6) : 0.1,
    completed: ollDone,
    moveCount: 8,
    durationMs: elapsedMs * 0.2,
  });

  // PLL phase
  phaseScores.push({
    method: 'CFOP', phase: 'PLL',
    confidence: ollDone ? (pllDone ? 1.0 : 0.7) : 0.1,
    completed: pllDone,
    moveCount: 12,
    durationMs: elapsedMs * 0.15,
  });

  const completedPhases = phaseScores.filter((p) => p.completed).length;
  const overallConfidence = (phaseScores.reduce((sum, p) => sum + p.confidence, 0) / phaseScores.length);

  return {
    primary: 'CFOP',
    isHybrid: false,
    phaseScores,
    overallConfidence,
  };
}
