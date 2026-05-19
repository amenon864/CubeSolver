'use client';
import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMachine } from '@xstate/react';

import { solveMachine } from '@/machines/solveMachine';
import { useCubeStore } from '@/stores/cubeStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { useFeedback } from '@/hooks/useFeedback';
import { useMoveInference } from '@/hooks/useMoveInference';
import { recognizeMethod } from '@/lib/method/MethodRecognizer';

import { Header } from '@/components/layout/Header';
import { CubeScene } from '@/components/cube/CubeScene';
import { WebcamCapture } from '@/components/webcam/WebcamCapture';
import { FaceScanOverlay } from '@/components/webcam/FaceScanOverlay';
import { ScanControls } from '@/components/webcam/ScanControls';
import { MoveTimeline } from '@/components/timeline/MoveTimeline';
import { FeedbackPanel } from '@/components/feedback/FeedbackPanel';

import type { CubeColor, FaceName, MoveRecord } from '@/types/cube';
import type { CubeState } from '@/types/cube';
import { SCAN_ORDER } from '@/lib/cube/cubeUtils';
import { solvedState } from '@/lib/cube/CubeState';

// Build a CubeState from scanned faces
function buildStateFromScan(scanned: Partial<Record<FaceName, CubeColor[]>>): CubeState {
  const state: CubeColor[] = [];
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceName[]) {
    const colors = scanned[face] ?? Array(9).fill('W') as CubeColor[];
    state.push(...colors);
  }
  return state;
}

export default function SolvePage() {
  const router = useRouter();
  const [state, send] = useMachine(solveMachine);

  const { setInitialState, pushMove, moveHistory, currentState, reset: resetCube } = useCubeStore();
  const { declaredMethod, setCurrentPhase, updateDetection, startSolve, endSolve, reset: resetSession } = useSessionStore();
  const { reset: resetFeedback } = useFeedbackStore();
  const { runFeedback } = useFeedback();

  // Scan state
  const [scannedFaces, setScannedFaces] = useState<Partial<Record<FaceName, CubeColor[]>>>({});
  const [currentScanFace, setCurrentScanFace] = useState<FaceName>('U');
  const [scanStage, setScanStage] = useState<'detecting' | 'confirming'>('detecting');
  const [pendingColors, setPendingColors] = useState<CubeColor[] | null>(null);
  const [liveColors, setLiveColors] = useState<CubeColor[] | null>(null);

  const machineState = state.value as string;
  const isScanning = machineState === 'scanning';
  const isSolving = machineState === 'solving';
  const isReviewing = machineState === 'reviewing';

  // Redirect home if no method selected
  useEffect(() => {
    if (!declaredMethod && machineState === 'idle') {
      router.replace('/');
    }
  }, [declaredMethod, machineState, router]);

  // Auto-start method selection when page loads
  useEffect(() => {
    if (declaredMethod && machineState === 'idle') {
      send({ type: 'SELECT_METHOD', method: declaredMethod });
    }
  }, [declaredMethod, machineState, send]);

  // Run method recognition after every move
  const handleMove = useCallback((record: MoveRecord) => {
    pushMove(record);
    if (moveHistory.length === 0) return;

    const result = recognizeMethod({
      currentState,
      moveHistory: [...moveHistory, record],
      elapsedMs: record.timestamp - (moveHistory[0]?.timestamp ?? record.timestamp),
    });
    updateDetection(result);
    if (result.phaseScores.length > 0) {
      const topPhase = result.phaseScores
        .filter((p) => p.method === result.primary)
        .sort((a, b) => b.confidence - a.confidence)[0];
      if (topPhase) setCurrentPhase(topPhase.phase);
    }

    // Auto-trigger feedback on solve
    if (machineState === 'solving') {
      send({ type: 'MOVE_DETECTED', move: record, newState: record.stateAfter });
    }
  }, [pushMove, moveHistory, currentState, updateDetection, setCurrentPhase, send, machineState]);

  useMoveInference(handleMove);

  // Run feedback when we enter reviewing
  useEffect(() => {
    if (isReviewing) {
      endSolve();
      runFeedback();
    }
  }, [isReviewing, endSolve, runFeedback]);

  // Scan handlers
  function handleCapture() {
    if (!liveColors) return;
    setPendingColors(liveColors);
    setScanStage('confirming');
  }

  function handleConfirm() {
    if (!pendingColors) return;
    const next = { ...scannedFaces, [currentScanFace]: pendingColors };
    setScannedFaces(next);
    setScanStage('detecting');
    setPendingColors(null);

    const scannedList = SCAN_ORDER.filter((f) => next[f]);
    const nextFace = SCAN_ORDER.find((f) => !next[f]);

    if (!nextFace) {
      // All faces scanned — build state and start solving
      const cubeState = buildStateFromScan(next);
      setInitialState(cubeState);
      startSolve();
      send({ type: 'SCAN_COMPLETE', cubeState });
    } else {
      setCurrentScanFace(nextFace);
    }
  }

  function handleRetake() {
    setScanStage('detecting');
    setPendingColors(null);
  }

  function handleReset() {
    send({ type: 'RESET' });
    resetCube();
    resetSession();
    resetFeedback();
    setScannedFaces({});
    setCurrentScanFace('U');
    setScanStage('detecting');
    setPendingColors(null);
    router.replace('/');
  }

  const scannedFaceNames = SCAN_ORDER.filter((f) => scannedFaces[f]);

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white overflow-hidden">
      <Header onReset={handleReset} />

      <div className="flex flex-1 min-h-0">
        {/* Left: Webcam */}
        <div className="w-72 shrink-0 flex flex-col gap-3 p-3 border-r border-gray-800 bg-gray-900/50">
          <WebcamCapture
            active={isScanning || isSolving}
            showOverlay={isScanning}
            onColors={setLiveColors}
            className="aspect-[4/3] w-full"
          />

          {isScanning && (
            <>
              <FaceScanOverlay
                currentFace={currentScanFace}
                scannedFaces={scannedFaceNames}
                detectedColors={scanStage === 'confirming' ? pendingColors : liveColors}
              />
              <ScanControls
                currentFace={currentScanFace}
                scannedFaces={scannedFaceNames}
                pendingColors={scanStage === 'detecting' ? liveColors : pendingColors}
                onCapture={handleCapture}
                onConfirm={handleConfirm}
                onRetake={handleRetake}
                onAbort={() => send({ type: 'SCAN_ABORTED' })}
                stage={scanStage}
              />
            </>
          )}

          {machineState === 'methodSelected' && (
            <button
              onClick={() => send({ type: 'START_SCAN' })}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
            >
              Scan Cube
            </button>
          )}

          {isSolving && (
            <div className="space-y-2 text-sm">
              <p className="text-gray-400">Keep the cube facing the camera. Each new position is detected automatically.</p>
              <button
                onClick={() => send({ type: 'MANUAL_COMPLETE' })}
                className="w-full py-2 bg-green-700 hover:bg-green-600 text-white rounded-lg text-sm transition-colors"
              >
                I&apos;m done solving
              </button>
            </div>
          )}
        </div>

        {/* Center: 3D Cube */}
        <div className="flex-1 min-w-0">
          <CubeScene className="w-full h-full" />
        </div>

        {/* Right: Feedback */}
        <div className="w-72 shrink-0 p-4 border-l border-gray-800 bg-gray-900/50 overflow-hidden">
          <FeedbackPanel />
        </div>
      </div>

      {/* Bottom: Move Timeline */}
      <div className="border-t border-gray-800 bg-gray-900/50 shrink-0">
        <MoveTimeline />
      </div>
    </div>
  );
}
