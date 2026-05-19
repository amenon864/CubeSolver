import type { CubeState } from '@/types/cube';
import type { MethodDetectionResult, PhaseScore } from '@/types/method';
import type { RecognizerInput } from './types';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

// ZZ phases: EOLine → ZZ-F2L → LL

// Edge orientation: an edge is "good" (correctly oriented for ZZ) if it has no U/D sticker on F/B/L/R faces
// Simplified check: count edges that have U or D color on a non-U/D face
function isEdgeOrientationComplete(state: CubeState): boolean {
  const uColor = state[FACE_OFFSET.U + 4];
  const dColor = state[FACE_OFFSET.D + 4];

  // Edge stickers on F/B/L/R faces (positions 1,3,5,7 on each)
  const fbrlFaces = [FACE_OFFSET.F, FACE_OFFSET.B, FACE_OFFSET.L, FACE_OFFSET.R];
  for (const base of fbrlFaces) {
    const edgePositions = [1, 3, 5, 7];
    for (const pos of edgePositions) {
      const color = state[base + pos];
      if (color === uColor || color === dColor) return false;
    }
  }
  return true;
}

// EOLine: EO complete + DL and DR edges placed
function isEOLineComplete(state: CubeState): boolean {
  if (!isEdgeOrientationComplete(state)) return false;
  const dCenter = state[FACE_OFFSET.D + 4];
  // DL edge: D[3] and L[7]
  if (state[FACE_OFFSET.D + 3] !== dCenter) return false;
  if (state[FACE_OFFSET.L + 7] !== state[FACE_OFFSET.L + 4]) return false;
  // DR edge: D[5] and R[7]
  if (state[FACE_OFFSET.D + 5] !== dCenter) return false;
  if (state[FACE_OFFSET.R + 7] !== state[FACE_OFFSET.R + 4]) return false;
  return true;
}

// ZZ-F2L: left and right 1x2x3 blocks solved (same as Roux blocks, achieved via ZZ approach)
function isZZF2LComplete(state: CubeState): boolean {
  const rCenter = state[FACE_OFFSET.R + 4];
  const lCenter = state[FACE_OFFSET.L + 4];
  const dCenter = state[FACE_OFFSET.D + 4];

  // Check all L-face stickers
  for (let i = 0; i < 9; i++) {
    if (state[FACE_OFFSET.L + i] !== lCenter) return false;
  }
  // Check all R-face stickers
  for (let i = 0; i < 9; i++) {
    if (state[FACE_OFFSET.R + i] !== rCenter) return false;
  }
  // Bottom layer minus top corners
  for (let i = 0; i < 9; i++) {
    if (state[FACE_OFFSET.D + i] !== dCenter) return false;
  }
  return true;
}

function isLLComplete(state: CubeState): boolean {
  for (let face = 0; face < 6; face++) {
    const base = face * 9;
    const center = state[base + 4];
    for (let i = 0; i < 9; i++) {
      if (state[base + i] !== center) return false;
    }
  }
  return true;
}

export function zzRecognize(input: RecognizerInput): MethodDetectionResult {
  const { currentState, moveHistory, elapsedMs } = input;
  const phaseScores: PhaseScore[] = [];

  const eoLine = isEOLineComplete(currentState);
  const zzF2L = isZZF2LComplete(currentState);
  const ll = isLLComplete(currentState);
  const eo = isEdgeOrientationComplete(currentState);

  phaseScores.push({
    method: 'ZZ', phase: 'EOLine',
    confidence: eoLine ? 1.0 : (eo ? 0.5 : 0.2),
    completed: eoLine,
    moveCount: Math.min(moveHistory.length, 10),
    durationMs: elapsedMs * 0.2,
  });

  phaseScores.push({
    method: 'ZZ', phase: 'ZZF2L',
    confidence: eoLine ? (zzF2L ? 1.0 : 0.4) : 0.1,
    completed: zzF2L,
    moveCount: 30,
    durationMs: elapsedMs * 0.5,
  });

  phaseScores.push({
    method: 'ZZ', phase: 'LL',
    confidence: zzF2L ? (ll ? 1.0 : 0.6) : 0.1,
    completed: ll,
    moveCount: 15,
    durationMs: elapsedMs * 0.3,
  });

  const overallConfidence = phaseScores.reduce((sum, p) => sum + p.confidence, 0) / phaseScores.length;

  return {
    primary: 'ZZ',
    isHybrid: false,
    phaseScores,
    overallConfidence,
  };
}
