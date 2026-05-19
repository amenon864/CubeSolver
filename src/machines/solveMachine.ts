import { setup, assign } from 'xstate';
import type { CubeState, MoveRecord } from '@/types/cube';
import type { SolvingMethod, MethodDetectionResult, PhaseName } from '@/types/method';
import { solvedState, isSolved } from '@/lib/cube/CubeState';

export interface SolveContext {
  declaredMethod: SolvingMethod | null;
  cubeState: CubeState;
  moveHistory: MoveRecord[];
  currentPhase: PhaseName | null;
  detectedMethod: MethodDetectionResult | null;
  solveStartTime: number | null;
  solveEndTime: number | null;
}

export type SolveEvent =
  | { type: 'SELECT_METHOD'; method: SolvingMethod }
  | { type: 'START_SCAN' }
  | { type: 'SCAN_COMPLETE'; cubeState: CubeState }
  | { type: 'SCAN_ABORTED' }
  | { type: 'MOVE_DETECTED'; move: MoveRecord; newState: CubeState }
  | { type: 'PHASE_CHANGED'; phase: PhaseName; detection: MethodDetectionResult }
  | { type: 'MANUAL_COMPLETE' }
  | { type: 'RESET' };

export const solveMachine = setup({
  types: {} as {
    context: SolveContext;
    events: SolveEvent;
  },
  actions: {
    setMethod: assign(({ event }) => {
      if (event.type !== 'SELECT_METHOD') return {};
      return { declaredMethod: event.method };
    }),
    applyScanResult: assign(({ event }) => {
      if (event.type !== 'SCAN_COMPLETE') return {};
      return { cubeState: event.cubeState };
    }),
    recordMove: assign(({ context, event }) => {
      if (event.type !== 'MOVE_DETECTED') return {};
      return {
        cubeState: event.newState,
        moveHistory: [...context.moveHistory, event.move],
      };
    }),
    updatePhase: assign(({ event }) => {
      if (event.type !== 'PHASE_CHANGED') return {};
      return { currentPhase: event.phase, detectedMethod: event.detection };
    }),
    markStartTime: assign(() => ({ solveStartTime: Date.now() })),
    markEndTime: assign(() => ({ solveEndTime: Date.now() })),
    resetContext: assign(() => ({
      cubeState: solvedState(),
      moveHistory: [],
      currentPhase: null,
      detectedMethod: null,
      solveStartTime: null,
      solveEndTime: null,
    })),
  },
  guards: {
    cubeIsSolved: ({ context }) => isSolved(context.cubeState),
  },
}).createMachine({
  id: 'solve',
  initial: 'idle',
  context: {
    declaredMethod: null,
    cubeState: solvedState(),
    moveHistory: [],
    currentPhase: null,
    detectedMethod: null,
    solveStartTime: null,
    solveEndTime: null,
  },
  states: {
    idle: {
      on: {
        SELECT_METHOD: { actions: 'setMethod', target: 'methodSelected' },
      },
    },
    methodSelected: {
      on: {
        START_SCAN: 'scanning',
        SELECT_METHOD: { actions: 'setMethod' },
        RESET: { actions: 'resetContext', target: 'idle' },
      },
    },
    scanning: {
      on: {
        SCAN_COMPLETE: { actions: 'applyScanResult', target: 'solving' },
        SCAN_ABORTED: 'methodSelected',
        RESET: { actions: 'resetContext', target: 'idle' },
      },
    },
    solving: {
      entry: 'markStartTime',
      on: {
        MOVE_DETECTED: [
          {
            guard: 'cubeIsSolved',
            actions: ['recordMove', 'markEndTime'],
            target: 'reviewing',
          },
          { actions: 'recordMove' },
        ],
        PHASE_CHANGED: { actions: 'updatePhase' },
        MANUAL_COMPLETE: { actions: 'markEndTime', target: 'reviewing' },
        RESET: { actions: 'resetContext', target: 'idle' },
      },
    },
    reviewing: {
      on: {
        RESET: { actions: 'resetContext', target: 'idle' },
      },
    },
  },
});
