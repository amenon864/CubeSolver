import type { MoveRecord } from '@/types/cube';
import type { MethodDetectionResult, SolvingMethod, PhaseScore } from '@/types/method';

export interface FeedbackItem {
  level: 'good' | 'warn' | 'tip';
  phase?: string;
  message: string;
}

// Expected move count ranges per phase per method
const PHASE_MOVE_BENCHMARKS: Record<string, { ideal: number; ok: number }> = {
  CrossBottom:   { ideal: 8,  ok: 12 },
  BottomCross:   { ideal: 10, ok: 16 },
  F2L:           { ideal: 28, ok: 40 },
  BottomCorners: { ideal: 12, ok: 20 },
  MiddleLayer:   { ideal: 12, ok: 20 },
  OLL:           { ideal: 9,  ok: 14 },
  PLL:           { ideal: 12, ok: 18 },
  TopCross:      { ideal: 8,  ok: 12 },
  TopCorners:    { ideal: 12, ok: 18 },
  LeftBlock:     { ideal: 14, ok: 22 },
  RightBlock:    { ideal: 14, ok: 22 },
  CMLL:          { ideal: 8,  ok: 14 },
  LSE:           { ideal: 10, ok: 18 },
  EOLine:        { ideal: 8,  ok: 14 },
  ZZF2L:         { ideal: 28, ok: 42 },
  LL:            { ideal: 14, ok: 22 },
};

// Advice for common over-move situations
const PHASE_ADVICE: Record<string, string> = {
  CrossBottom:   'Work on planning the cross in fewer moves — aim to solve it in ≤8 moves. Practice color-neutral cross or at least 2-look cross.',
  BottomCross:   'Try to plan the full cross before executing. Watch cross tutorials for efficient 2-3 move insertions.',
  F2L:           'Look for F2L pairs while solving others (lookahead). Aim for 6-9 moves per pair, avoiding cube rotations.',
  BottomCorners: 'Practice the corner insertion algorithm until it is automatic. Try to set up corners with fewer moves.',
  MiddleLayer:   'Learn the two standard edge insertion algorithms by heart to avoid extended searches.',
  OLL:           'Learn 2-look OLL (9 cases) first, then work toward full OLL (57 cases). This reduces OLL move count significantly.',
  PLL:           'Learn the 21 PLL cases — recognizing them quickly from any angle is the key skill.',
  TopCross:      'Work on recognizing the top cross case immediately after finishing the middle layer.',
  TopCorners:    'Ensure you are using the correct corner permutation algorithm for each case.',
  LeftBlock:     'Build the left block in the inspection phase. Aim for efficient 1x1x2 then 1x2x3 construction.',
  RightBlock:    'Set up the right block while preserving the left. Avoid undoing left block pieces.',
  CMLL:          'Learn all 42 CMLL cases — recognition from 2 sides speeds up execution.',
  LSE:           'Focus on efficient M-slice moves and edge orientation recognition (EO tracking during FB/SB).',
  EOLine:        'Learn to spot bad edges quickly. Practice EOLine in 6-8 moves from any scramble.',
  ZZF2L:         'Maintain EO throughout F2L. Avoid S/E moves that break edge orientation.',
  LL:            'Develop a full LL system (ZBLL or at minimum OCLL + CPLL) for ZZ.',
};

// Count moves per phase from history
function countMovesPerPhase(history: MoveRecord[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of history) {
    const phase = r.phaseAtTime || 'unknown';
    map.set(phase, (map.get(phase) ?? 0) + 1);
  }
  return map;
}

export function generateFeedback(
  history: MoveRecord[],
  detection: MethodDetectionResult,
  declared: SolvingMethod | null,
): FeedbackItem[] {
  const items: FeedbackItem[] = [];
  const movesPerPhase = countMovesPerPhase(history);
  const totalMoves = history.length;

  // ── Overall solve summary ───────────────────────────────────────────────
  if (totalMoves === 0) {
    items.push({ level: 'tip', message: 'No moves recorded yet. Complete a solve to get feedback.' });
    return items;
  }

  if (totalMoves <= 40) {
    items.push({ level: 'good', message: `Excellent efficiency — solved in ${totalMoves} moves. Sub-40 is competitive!` });
  } else if (totalMoves <= 60) {
    items.push({ level: 'good', message: `Good solve — ${totalMoves} moves. With more practice you can push toward sub-50.` });
  } else if (totalMoves <= 100) {
    items.push({ level: 'warn', message: `${totalMoves} moves used. There is room for improvement — see phase-by-phase notes below.` });
  } else {
    items.push({ level: 'warn', message: `${totalMoves} moves is quite high. Focus on reducing redundant moves, especially in F2L / block-building.` });
  }

  // ── Method detection vs declared ───────────────────────────────────────
  if (detection.isHybrid && detection.secondaryMethod) {
    items.push({
      level: 'warn',
      message: `Hybrid detected: you used ${detection.primary} for most phases, but switched to ${detection.secondaryMethod} techniques in others. While hybrids can work, consistency within one method usually improves lookahead and recognition speed.`,
    });
  } else if (declared && declared !== detection.primary && detection.overallConfidence > 0.6) {
    items.push({
      level: 'tip',
      message: `You declared ${declared} but your solving pattern looks more like ${detection.primary} (${Math.round(detection.overallConfidence * 100)}% confidence). That is fine — keep developing your preferred approach.`,
    });
  } else if (detection.overallConfidence >= 0.75) {
    items.push({
      level: 'good',
      message: `Clean ${detection.primary} execution detected with ${Math.round(detection.overallConfidence * 100)}% confidence. Your phase ordering is consistent.`,
    });
  }

  // ── Per-phase move count analysis ──────────────────────────────────────
  for (const [phase, count] of movesPerPhase.entries()) {
    if (phase === 'unknown') continue;
    const bench = PHASE_MOVE_BENCHMARKS[phase];
    if (!bench) continue;

    if (count <= bench.ideal) {
      items.push({
        level: 'good',
        phase,
        message: `${phase}: ${count} moves — excellent (target ≤${bench.ideal}).`,
      });
    } else if (count <= bench.ok) {
      items.push({
        level: 'tip',
        phase,
        message: `${phase}: ${count} moves — decent but improvable (target ≤${bench.ideal}). ${PHASE_ADVICE[phase] ?? ''}`,
      });
    } else {
      items.push({
        level: 'warn',
        phase,
        message: `${phase}: ${count} moves — above target (ideal ≤${bench.ideal}, ok ≤${bench.ok}). ${PHASE_ADVICE[phase] ?? ''}`,
      });
    }
  }

  // ── Look for back-tracking (solving then un-solving pieces) ────────────
  const backtrackCount = detectBacktracking(history);
  if (backtrackCount > 0) {
    items.push({
      level: 'warn',
      message: `Detected ~${backtrackCount} possible back-tracking move(s) where previously solved pieces were disrupted. Work on planning moves ahead to avoid undoing your own work.`,
    });
  }

  // ── Rotation overuse ───────────────────────────────────────────────────
  // (rotations would show as repeated same-layer opposite moves — approximate heuristic)
  const cancelCount = detectCancellations(history);
  if (cancelCount > 0) {
    items.push({
      level: 'warn',
      message: `Found ${cancelCount} adjacent move pair(s) that cancel each other out (e.g. R then R'). These waste time — look ahead further to avoid them.`,
    });
  }

  return items;
}

// Heuristic: detect R followed by R' or U followed by U' etc. (cancellations)
function detectCancellations(history: MoveRecord[]): number {
  let count = 0;
  for (let i = 0; i < history.length - 1; i++) {
    const a = history[i].move;
    const b = history[i + 1].move;
    if (isCancellation(a, b)) count++;
  }
  return count;
}

function isCancellation(a: string, b: string): boolean {
  const pairs: [string, string][] = [
    ['U', "U'"], ["U'", 'U'], ['D', "D'"], ["D'", 'D'],
    ['R', "R'"], ["R'", 'R'], ['L', "L'"], ["L'", 'L'],
    ['F', "F'"], ["F'", 'F'], ['B', "B'"], ["B'", 'B'],
  ];
  return pairs.some(([x, y]) => x === a && y === b);
}

// Heuristic: if stateAfter of move N is identical to stateBefore of move N-K,
// the solver undid their own work. We check a 3-move window.
function detectBacktracking(history: MoveRecord[]): number {
  let count = 0;
  for (let i = 3; i < history.length; i++) {
    const current = history[i].stateAfter;
    const earlier = history[i - 3].stateBefore;
    if (statesMatchSimple(current, earlier)) count++;
  }
  return count;
}

function statesMatchSimple(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
