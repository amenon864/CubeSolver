import { useEffect, useRef } from 'react';
import type { CubeState, MoveRecord } from '@/types/cube';
import { inferMove, statesEqual } from '@/lib/cube/moveParser';
import { useCubeStore } from '@/stores/cubeStore';
import { useSessionStore } from '@/stores/sessionStore';

export function useMoveInference(
  onMove?: (record: MoveRecord) => void,
) {
  const currentState = useCubeStore((s) => s.currentState);
  const pushMove = useCubeStore((s) => s.pushMove);
  const currentPhase = useSessionStore((s) => s.currentPhase);
  const prevStateRef = useRef<CubeState>(currentState);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (statesEqual(prev, currentState)) return;

    const move = inferMove(prev, currentState);
    if (move) {
      const record: MoveRecord = {
        move,
        timestamp: Date.now(),
        stateBefore: prev,
        stateAfter: currentState,
        phaseAtTime: currentPhase ?? 'unknown',
      };
      onMove?.(record);
    }
    prevStateRef.current = currentState;
  }, [currentState, currentPhase, onMove]);
}
