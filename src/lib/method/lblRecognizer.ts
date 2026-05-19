import type { CubeState } from '@/types/cube';
import type { MethodDetectionResult, PhaseScore } from '@/types/method';
import type { RecognizerInput } from './types';
import { FACE_OFFSET } from '@/lib/cube/CubeState';

// LBL phases: BottomCross → BottomCorners → MiddleLayer → TopCross → TopCorners

function isBottomCross(state: CubeState): boolean {
  const dCenter = state[FACE_OFFSET.D + 4];
  if (state[FACE_OFFSET.D + 1] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 3] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 5] !== dCenter) return false;
  if (state[FACE_OFFSET.D + 7] !== dCenter) return false;
  if (state[FACE_OFFSET.F + 7] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.R + 7] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.B + 7] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.L + 7] !== state[FACE_OFFSET.L + 4]) return false;
  return true;
}

function isBottomLayerComplete(state: CubeState): boolean {
  const dCenter = state[FACE_OFFSET.D + 4];
  for (let i = 0; i < 9; i++) {
    if (state[FACE_OFFSET.D + i] !== dCenter) return false;
  }
  // Bottom row of all side faces
  if (state[FACE_OFFSET.F + 6] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.F + 7] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.F + 8] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.R + 6] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.R + 7] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.R + 8] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.B + 6] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.B + 7] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.B + 8] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.L + 6] !== state[FACE_OFFSET.L + 4]) return false;
  if (state[FACE_OFFSET.L + 7] !== state[FACE_OFFSET.L + 4]) return false;
  if (state[FACE_OFFSET.L + 8] !== state[FACE_OFFSET.L + 4]) return false;
  return true;
}

function isMiddleLayerComplete(state: CubeState): boolean {
  if (!isBottomLayerComplete(state)) return false;
  // Middle row of F/R/B/L faces (positions 3,4,5)
  if (state[FACE_OFFSET.F + 3] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.F + 4] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.F + 5] !== state[FACE_OFFSET.F + 4]) return false;
  if (state[FACE_OFFSET.R + 3] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.R + 5] !== state[FACE_OFFSET.R + 4]) return false;
  if (state[FACE_OFFSET.B + 3] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.B + 5] !== state[FACE_OFFSET.B + 4]) return false;
  if (state[FACE_OFFSET.L + 3] !== state[FACE_OFFSET.L + 4]) return false;
  if (state[FACE_OFFSET.L + 5] !== state[FACE_OFFSET.L + 4]) return false;
  return true;
}

function isTopCrossComplete(state: CubeState): boolean {
  const uCenter = state[FACE_OFFSET.U + 4];
  // U face cross: positions 1, 3, 4, 5, 7
  return (
    state[FACE_OFFSET.U + 1] === uCenter &&
    state[FACE_OFFSET.U + 3] === uCenter &&
    state[FACE_OFFSET.U + 5] === uCenter &&
    state[FACE_OFFSET.U + 7] === uCenter
  );
}

function isTopLayerComplete(state: CubeState): boolean {
  for (let face = 0; face < 6; face++) {
    const base = face * 9;
    const center = state[base + 4];
    for (let i = 0; i < 9; i++) {
      if (state[base + i] !== center) return false;
    }
  }
  return true;
}

export function lblRecognize(input: RecognizerInput): MethodDetectionResult {
  const { currentState, moveHistory, elapsedMs } = input;
  const phaseScores: PhaseScore[] = [];

  const bottomCross = isBottomCross(currentState);
  const bottomCorners = isBottomLayerComplete(currentState);
  const middleLayer = isMiddleLayerComplete(currentState);
  const topCross = isTopCrossComplete(currentState);
  const topCorners = isTopLayerComplete(currentState);

  phaseScores.push({
    method: 'LBL', phase: 'BottomCross',
    confidence: bottomCross ? 1.0 : 0.3,
    completed: bottomCross,
    moveCount: Math.min(moveHistory.length, 12),
    durationMs: elapsedMs * 0.15,
  });

  phaseScores.push({
    method: 'LBL', phase: 'BottomCorners',
    confidence: bottomCross ? (bottomCorners ? 1.0 : 0.5) : 0.1,
    completed: bottomCorners,
    moveCount: 16,
    durationMs: elapsedMs * 0.2,
  });

  phaseScores.push({
    method: 'LBL', phase: 'MiddleLayer',
    confidence: bottomCorners ? (middleLayer ? 1.0 : 0.5) : 0.1,
    completed: middleLayer,
    moveCount: 16,
    durationMs: elapsedMs * 0.25,
  });

  phaseScores.push({
    method: 'LBL', phase: 'TopCross',
    confidence: middleLayer ? (topCross ? 1.0 : 0.5) : 0.1,
    completed: topCross,
    moveCount: 8,
    durationMs: elapsedMs * 0.2,
  });

  phaseScores.push({
    method: 'LBL', phase: 'TopCorners',
    confidence: topCross ? (topCorners ? 1.0 : 0.6) : 0.1,
    completed: topCorners,
    moveCount: 12,
    durationMs: elapsedMs * 0.2,
  });

  const overallConfidence = phaseScores.reduce((sum, p) => sum + p.confidence, 0) / phaseScores.length;

  return {
    primary: 'LBL',
    isHybrid: false,
    phaseScores,
    overallConfidence,
  };
}
