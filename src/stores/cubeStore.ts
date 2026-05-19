import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { CubeState, MoveRecord } from '@/types/cube';
import { solvedState } from '@/lib/cube/CubeState';

interface CubeStore {
  currentState: CubeState;
  initialState: CubeState;
  moveHistory: MoveRecord[];
  pendingAnimation: MoveRecord | null;

  setCurrentState: (state: CubeState) => void;
  setInitialState: (state: CubeState) => void;
  pushMove: (move: MoveRecord) => void;
  setPendingAnimation: (move: MoveRecord | null) => void;
  clearPendingAnimation: () => void;
  reset: () => void;
}

export const useCubeStore = create<CubeStore>()(
  immer((set) => ({
    currentState: solvedState(),
    initialState: solvedState(),
    moveHistory: [],
    pendingAnimation: null,

    setCurrentState: (state) => set((s) => { s.currentState = state; }),
    setInitialState: (state) => set((s) => {
      s.initialState = state;
      s.currentState = state;
    }),
    pushMove: (move) => set((s) => {
      s.moveHistory.push(move);
      s.currentState = move.stateAfter;
      s.pendingAnimation = move;
    }),
    setPendingAnimation: (move) => set((s) => { s.pendingAnimation = move; }),
    clearPendingAnimation: () => set((s) => { s.pendingAnimation = null; }),
    reset: () => set((s) => {
      s.currentState = solvedState();
      s.initialState = solvedState();
      s.moveHistory = [];
      s.pendingAnimation = null;
    }),
  }))
);
