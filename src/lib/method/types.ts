import type { SolvingMethod, PhaseName, PhaseScore, MethodDetectionResult } from '@/types/method';
import type { CubeState } from '@/types/cube';
import type { MoveRecord } from '@/types/cube';

export interface RecognizerInput {
  currentState: CubeState;
  moveHistory: MoveRecord[];
  elapsedMs: number;
}

export interface Recognizer {
  method: SolvingMethod;
  detect(input: RecognizerInput): MethodDetectionResult;
}
