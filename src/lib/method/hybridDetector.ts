import type { MethodDetectionResult } from '@/types/method';
import type { SolvingMethod } from '@/types/method';

const HYBRID_THRESHOLD = 0.35;
const PURE_THRESHOLD = 0.75;

export function detectHybrid(results: MethodDetectionResult[]): MethodDetectionResult {
  // Sort by confidence descending
  const sorted = [...results].sort((a, b) => b.overallConfidence - a.overallConfidence);
  const primary = sorted[0];
  const secondary = sorted[1];

  // If primary is strongly dominant, it's a pure method
  if (primary.overallConfidence >= PURE_THRESHOLD) {
    return { ...primary, isHybrid: false };
  }

  // If secondary also has notable confidence, it's a hybrid
  if (secondary && secondary.overallConfidence >= HYBRID_THRESHOLD) {
    return {
      ...primary,
      isHybrid: true,
      secondaryMethod: secondary.primary,
      phaseScores: [...primary.phaseScores, ...secondary.phaseScores],
      overallConfidence: (primary.overallConfidence + secondary.overallConfidence) / 2,
    };
  }

  return { ...primary, isHybrid: false };
}
