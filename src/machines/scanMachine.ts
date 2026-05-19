import { setup, assign, fromCallback } from 'xstate';
import type { CubeColor, FaceName } from '@/types/cube';
import { SCAN_ORDER } from '@/lib/cube/cubeUtils';

export interface ScanContext {
  scannedFaces: Partial<Record<FaceName, CubeColor[]>>;
  currentFace: FaceName;
  error: string | null;
}

export type ScanEvent =
  | { type: 'FACE_SELECTED'; face: FaceName }
  | { type: 'COLORS_DETECTED'; colors: CubeColor[] }
  | { type: 'DETECTION_FAILED'; reason: string }
  | { type: 'CONFIRM' }
  | { type: 'RETAKE' }
  | { type: 'ABORT' };

export const scanMachine = setup({
  types: {} as {
    context: ScanContext;
    events: ScanEvent;
    output: Partial<Record<FaceName, CubeColor[]>>;
  },
  actions: {
    setFace: assign(({ context, event }) => {
      if (event.type !== 'FACE_SELECTED') return {};
      return { currentFace: event.face };
    }),
    storeFace: assign(({ context, event }) => {
      if (event.type !== 'COLORS_DETECTED') return {};
      return {
        scannedFaces: { ...context.scannedFaces, [context.currentFace]: event.colors },
        error: null,
      };
    }),
    setError: assign(({ context, event }) => {
      if (event.type !== 'DETECTION_FAILED') return {};
      return { error: event.reason };
    }),
    advanceFace: assign(({ context }) => {
      const idx = SCAN_ORDER.indexOf(context.currentFace);
      const next = SCAN_ORDER[idx + 1];
      return next ? { currentFace: next } : {};
    }),
  },
  guards: {
    allFacesScanned: ({ context }) => {
      return SCAN_ORDER.every(f => context.scannedFaces[f] !== undefined);
    },
    moreToScan: ({ context }) => {
      return !SCAN_ORDER.every(f => context.scannedFaces[f] !== undefined);
    },
  },
}).createMachine({
  id: 'scan',
  initial: 'waitingForFace',
  context: {
    scannedFaces: {},
    currentFace: 'U',
    error: null,
  },
  output: ({ context }) => context.scannedFaces,
  states: {
    waitingForFace: {
      on: {
        FACE_SELECTED: { actions: 'setFace', target: 'detecting' },
        ABORT: 'aborted',
      },
    },
    detecting: {
      on: {
        COLORS_DETECTED: { actions: 'storeFace', target: 'confirming' },
        DETECTION_FAILED: { actions: 'setError', target: 'waitingForFace' },
        ABORT: 'aborted',
      },
    },
    confirming: {
      on: {
        CONFIRM: [
          { guard: 'allFacesScanned', target: 'complete' },
          { guard: 'moreToScan', actions: 'advanceFace', target: 'waitingForFace' },
        ],
        RETAKE: 'detecting',
        ABORT: 'aborted',
      },
    },
    complete: { type: 'final' },
    aborted: { type: 'final' },
  },
});
