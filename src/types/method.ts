export type SolvingMethod = 'CFOP' | 'Roux' | 'ZZ' | 'LBL';

export type CFOPPhase = 'CrossBottom' | 'F2L' | 'OLL' | 'PLL';
export type RouxPhase = 'LeftBlock' | 'RightBlock' | 'CMLL' | 'LSE';
export type ZZPhase = 'EOLine' | 'ZZF2L' | 'LL';
export type LBLPhase = 'BottomCross' | 'BottomCorners' | 'MiddleLayer' | 'TopCross' | 'TopCorners';
export type PhaseName = CFOPPhase | RouxPhase | ZZPhase | LBLPhase;

export interface PhaseScore {
  method: SolvingMethod;
  phase: PhaseName;
  confidence: number;
  completed: boolean;
  moveCount: number;
  durationMs: number;
}

export interface MethodDetectionResult {
  primary: SolvingMethod;
  isHybrid: boolean;
  secondaryMethod?: SolvingMethod;
  phaseScores: PhaseScore[];
  overallConfidence: number;
}
