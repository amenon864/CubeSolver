// Infer which move was made by testing all 18 base moves and comparing the
// resulting state's U/F/R faces against the newly-scanned partial state.
// Every move affects at least one sticker on U, F, or R, so 27 stickers
// is sufficient to uniquely identify any move.

import type { CubeState, CubeColor, MoveNotation } from '@/types/cube';
import { BASE_MOVES, applyMove, FACE_OFFSET } from './CubeState';
import type { ThreeFaceScan } from '@/lib/color/threeFaceDetector';

// Extract U/F/R stickers from a full CubeState as a ThreeFaceScan
export function extractUFR(state: CubeState): ThreeFaceScan {
  const slice = (off: number) => state.slice(off, off + 9) as CubeColor[];
  return {
    U: slice(FACE_OFFSET.U),
    F: slice(FACE_OFFSET.F),
    R: slice(FACE_OFFSET.R),
  };
}

// Count matching stickers between two partial scans
function matchScore(a: ThreeFaceScan, b: ThreeFaceScan): number {
  let matches = 0;
  for (let i = 0; i < 9; i++) {
    if (a.U[i] === b.U[i]) matches++;
    if (a.F[i] === b.F[i]) matches++;
    if (a.R[i] === b.R[i]) matches++;
  }
  return matches; // max 27
}

export interface MoveInferenceResult {
  move: MoveNotation;
  confidence: number; // 0–1, ratio of matching stickers
  newState: CubeState;
}

export function inferMoveFromPartialScan(
  currentState: CubeState,
  scanned: ThreeFaceScan,
  minConfidence = 0.80,
): MoveInferenceResult | null {
  let best: MoveInferenceResult | null = null;

  for (const move of BASE_MOVES) {
    const predicted = applyMove(currentState, move);
    const predictedUFR = extractUFR(predicted);
    const score = matchScore(predictedUFR, scanned);
    const confidence = score / 27;

    if (!best || confidence > best.confidence) {
      best = { move, confidence, newState: predicted };
    }
  }

  if (best && best.confidence >= minConfidence) return best;
  return null;
}
