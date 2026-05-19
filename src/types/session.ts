import type { SolvingMethod, MethodDetectionResult, PhaseName } from './method';
import type { MoveRecord } from './cube';

export interface SessionState {
  id: string;
  declaredMethod: SolvingMethod | null;
  detectedMethod: MethodDetectionResult | null;
  currentPhase: PhaseName | null;
  solveStartTime: number | null;
  solveEndTime: number | null;
  moveHistory: MoveRecord[];
}

export interface FeedbackMessage {
  id: string;
  content: string;
  isStreaming: boolean;
  timestamp: number;
}
