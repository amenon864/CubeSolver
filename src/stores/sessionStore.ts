import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { SolvingMethod, MethodDetectionResult, PhaseName, PhaseScore } from '@/types/method';

interface SessionStore {
  declaredMethod: SolvingMethod | null;
  detectedMethod: MethodDetectionResult | null;
  currentPhase: PhaseName | null;
  phaseHistory: PhaseScore[];
  solveStartTime: number | null;
  solveEndTime: number | null;
  isScanning: boolean;
  isSolving: boolean;

  setDeclaredMethod: (method: SolvingMethod) => void;
  updateDetection: (result: MethodDetectionResult) => void;
  setCurrentPhase: (phase: PhaseName) => void;
  addPhaseScore: (score: PhaseScore) => void;
  startSolve: () => void;
  endSolve: () => void;
  setScanning: (v: boolean) => void;
  reset: () => void;
}

export const useSessionStore = create<SessionStore>()(
  immer((set) => ({
    declaredMethod: null,
    detectedMethod: null,
    currentPhase: null,
    phaseHistory: [],
    solveStartTime: null,
    solveEndTime: null,
    isScanning: false,
    isSolving: false,

    setDeclaredMethod: (method) => set((s) => { s.declaredMethod = method; }),
    updateDetection: (result) => set((s) => { s.detectedMethod = result; }),
    setCurrentPhase: (phase) => set((s) => { s.currentPhase = phase; }),
    addPhaseScore: (score) => set((s) => { s.phaseHistory.push(score); }),
    startSolve: () => set((s) => { s.solveStartTime = Date.now(); s.isSolving = true; }),
    endSolve: () => set((s) => { s.solveEndTime = Date.now(); s.isSolving = false; }),
    setScanning: (v) => set((s) => { s.isScanning = v; }),
    reset: () => set((s) => {
      s.declaredMethod = null;
      s.detectedMethod = null;
      s.currentPhase = null;
      s.phaseHistory = [];
      s.solveStartTime = null;
      s.solveEndTime = null;
      s.isScanning = false;
      s.isSolving = false;
    }),
  }))
);
