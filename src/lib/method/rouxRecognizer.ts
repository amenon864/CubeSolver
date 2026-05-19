import type { CubeState } from '@/types/cube';
import type { MethodDetectionResult, PhaseScore } from '@/types/method';
import type { RecognizerInput } from './types';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

// Roux phases: LeftBlock → RightBlock → CMLL → LSE

// Check the left 1x2x3 block (L face, columns closest to L)
// Left block: L face center + DL edge + 4 L-face edges + 2 DL/UL corners
function isLeftBlockSolved(state: CubeState): boolean {
  const lCenter = state[FACE_OFFSET.L + 4];
  const dCenter = state[FACE_OFFSET.D + 4];

  // L face: all 9 should match (but we only care about the 1x2x3 block)
  // Left block = F-L-D corner, F-L edge, F-L-U corner (in D layer + M layer on L side)
  // Simplified: check L-face left column and D-face left column all match centers
  const lCol = [
    state[FACE_OFFSET.L + 0], state[FACE_OFFSET.L + 3], state[FACE_OFFSET.L + 6],
    state[FACE_OFFSET.L + 1], state[FACE_OFFSET.L + 4], state[FACE_OFFSET.L + 7],
    state[FACE_OFFSET.L + 2], state[FACE_OFFSET.L + 5], state[FACE_OFFSET.L + 8],
  ];
  if (!lCol.every((c) => c === lCenter)) return false;

  // D face left column: positions 0, 3, 6
  if (state[FACE_OFFSET.D + 0] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 3] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 6] !== dCenter) return false;
  return true;
}

function isRightBlockSolved(state: CubeState): boolean {
  const rCenter = state[FACE_OFFSET.R + 4];
  const dCenter = state[FACE_OFFSET.D + 4];

  const rCol = [
    state[FACE_OFFSET.R + 0], state[FACE_OFFSET.R + 3], state[FACE_OFFSET.R + 6],
    state[FACE_OFFSET.R + 1], state[FACE_OFFSET.R + 4], state[FACE_OFFSET.R + 7],
    state[FACE_OFFSET.R + 2], state[FACE_OFFSET.R + 5], state[FACE_OFFSET.R + 8],
  ];
  if (!rCol.every((c) => c === rCenter)) return false;

  // D face right column: positions 2, 5, 8
  if (state[FACE_OFFSET.D + 2] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 5] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 8] !== dCenter) return false;
  return true;
}

// CMLL complete: all 4 U-face corners are correctly oriented and permuted
// This means U face corners + their adjacent stickers all match centers
function isCMLLComplete(state: CubeState): boolean {
  const uCenter = state[FACE_OFFSET.U + 4];
  // U face corners: positions 0, 2, 6, 8
  if (state[FACE_OFFSET.U + 0] !== uCenter) return false;
  if (state[FACE_OFFSET.U + 2] !== uCenter) return false;
  if (state[FACE_OFFSET.U + 6] !== uCenter) return false;
  if (state[FACE_OFFSET.U + 8] !== uCenter) return false;

  // Adjacent corner stickers
  if (state[FACE_OFFSET.F + 0] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.F + 2] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.R + 0] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.L + 2] !== state[FACE_OFFSET.L + 4]) return false;
  return true;
}

// LSE complete: the last 6 edges (M-slice) are solved
function isLSEComplete(state: CubeState): boolean {
  // Full cube solved check (after left+right blocks and CMLL, this means full solve)
  for (let face = 0; face < 6; face++) {
    const base = face * 9;
    const center = state[base + 4];
    for (let i = 0; i < 9; i++) {
      if (state[base + i] !== center) return false;
    }
  }
  return true;
}

export function rouxRecognize(input: RecognizerInput): MethodDetectionResult {
  const { currentState, moveHistory, elapsedMs } = input;
  const phaseScores: PhaseScore[] = [];

  const leftBlock = isLeftBlockSolved(currentState);
  const rightBlock = isRightBlockSolved(currentState);
  const cmll = isCMLLComplete(currentState);
  const lse = isLSEComplete(currentState);

  phaseScores.push({
    method: 'Roux', phase: 'LeftBlock',
    confidence: leftBlock ? 1.0 : 0.3,
    completed: leftBlock,
    moveCount: Math.min(moveHistory.length, 15),
    durationMs: elapsedMs * 0.2,
  });

  phaseScores.push({
    method: 'Roux', phase: 'RightBlock',
    confidence: leftBlock ? (rightBlock ? 1.0 : 0.5) : 0.1,
    completed: rightBlock,
    moveCount: 15,
    durationMs: elapsedMs * 0.2,
  });

  phaseScores.push({
    method: 'Roux', phase: 'CMLL',
    confidence: (leftBlock && rightBlock) ? (cmll ? 1.0 : 0.5) : 0.1,
    completed: cmll,
    moveCount: 8,
    durationMs: elapsedMs * 0.3,
  });

  phaseScores.push({
    method: 'Roux', phase: 'LSE',
    confidence: cmll ? (lse ? 1.0 : 0.6) : 0.1,
    completed: lse,
    moveCount: 12,
    durationMs: elapsedMs * 0.3,
  });

  const overallConfidence = phaseScores.reduce((sum, p) => sum + p.confidence, 0) / phaseScores.length;

  return {
    primary: 'Roux',
    isHybrid: false,
    phaseScores,
    overallConfidence,
  };
}
