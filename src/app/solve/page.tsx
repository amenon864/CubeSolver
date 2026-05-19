'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useMachine } from '@xstate/react';

import { solveMachine } from '@/machines/solveMachine';
import { useCubeStore } from '@/stores/cubeStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { useFeedback } from '@/hooks/useFeedback';
import { useWebcam } from '@/hooks/useWebcam';
import { useColorDetection } from '@/hooks/useColorDetection';
import { useLiveMoveDetection } from '@/hooks/useLiveMoveDetection';
import { recognizeMethod } from '@/lib/method/MethodRecognizer';
import { calibrateFromFaceScan, buildClassifier } from '@/lib/color/colorCalibration';
import { drawGridOverlay } from '@/lib/color/colorDetector';
import { COLOR_HEX } from '@/lib/cube/cubeUtils';

import { Header } from '@/components/layout/Header';
import { CubeScene } from '@/components/cube/CubeScene';
import { FaceScanOverlay } from '@/components/webcam/FaceScanOverlay';
import { ScanControls } from '@/components/webcam/ScanControls';
import { MoveTimeline } from '@/components/timeline/MoveTimeline';
import { FeedbackPanel } from '@/components/feedback/FeedbackPanel';

import type { CubeColor, FaceName, MoveNotation, MoveRecord } from '@/types/cube';
import type { CubeState } from '@/types/cube';
import { SCAN_ORDER } from '@/lib/cube/cubeUtils';

function buildStateFromScan(scanned: Partial<Record<FaceName, CubeColor[]>>): CubeState {
  const state: CubeColor[] = [];
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceName[]) {
    state.push(...(scanned[face] ?? (Array(9).fill('W') as CubeColor[])));
  }
  return state;
}

export default function SolvePage() {
  const router = useRouter();
  const [solveState, send] = useMachine(solveMachine);

  const { setInitialState, pushMove, currentState, reset: resetCube } = useCubeStore();
  const { declaredMethod, setCurrentPhase, updateDetection, startSolve, endSolve, reset: resetSession } = useSessionStore();
  const { reset: resetFeedback } = useFeedbackStore();
  const { runFeedback } = useFeedback();

  const classifierRef = useRef(buildClassifier());

  // Single shared webcam
  const webcam = useWebcam();
  const scanOverlayRef = useRef<HTMLCanvasElement>(null);
  const liveOverlayRef = useRef<HTMLCanvasElement>(null);

  // Scan state
  const [scannedFaces, setScannedFaces] = useState<Partial<Record<FaceName, CubeColor[]>>>({});
  const [currentScanFace, setCurrentScanFace] = useState<FaceName>('U');
  const [scanStage, setScanStage] = useState<'detecting' | 'confirming'>('detecting');
  const [pendingSnapshot, setPendingSnapshot] = useState<{
    colors: CubeColor[];
    rawRgbs: { r: number; g: number; b: number }[];
  } | null>(null);
  const [liveColors, setLiveColors] = useState<CubeColor[] | null>(null);

  const machineState = solveState.value as string;
  const isScanning = machineState === 'scanning';
  const isSolving  = machineState === 'solving';
  const isReviewing = machineState === 'reviewing';

  // Start camera as soon as the page mounts
  useEffect(() => {
    webcam.start();
    return () => webcam.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redirect home if no method selected
  useEffect(() => {
    if (!declaredMethod && machineState === 'idle') router.replace('/');
  }, [declaredMethod, machineState, router]);

  // Auto-advance idle → methodSelected once declaredMethod is set
  useEffect(() => {
    if (declaredMethod && machineState === 'idle') {
      send({ type: 'SELECT_METHOD', method: declaredMethod });
    }
  }, [declaredMethod, machineState, send]);

  // Trigger feedback when solve is reviewed
  useEffect(() => {
    if (isReviewing) { endSolve(); runFeedback(); }
  }, [isReviewing, endSolve, runFeedback]);

  // Color detection + overlay drawing during the 6-face scan
  const { detectedColors, snapshot: takeScanSnapshot } = useColorDetection(webcam.videoRef, {
    enabled: isScanning && webcam.isReady,
  });

  useEffect(() => {
    if (!isScanning || !scanOverlayRef.current || !webcam.isReady) return;
    const canvas = scanOverlayRef.current;
    const video = webcam.videoRef.current;
    if (!video) return;
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGridOverlay(ctx, canvas, detectedColors, COLOR_HEX);
  }, [detectedColors, isScanning, webcam.isReady, webcam.videoRef]);

  // Keep liveColors in sync for the scan overlay UI
  useEffect(() => { setLiveColors(detectedColors); }, [detectedColors]);

  // Live move detection during solving (3-face grid + motion)
  const currentStateRef = useRef<CubeState>(currentState);
  useEffect(() => { currentStateRef.current = currentState; }, [currentState]);

  const handleLiveMove = useCallback((move: MoveNotation, newState: CubeState) => {
    const record: MoveRecord = {
      move,
      timestamp: Date.now(),
      stateBefore: currentStateRef.current,
      stateAfter: newState,
      phaseAtTime: useSessionStore.getState().currentPhase ?? 'unknown',
    };
    pushMove(record);

    const history = useCubeStore.getState().moveHistory;
    const result = recognizeMethod({
      currentState: newState,
      moveHistory: history,
      elapsedMs: record.timestamp - (history[0]?.timestamp ?? record.timestamp),
    });
    updateDetection(result);
    const topPhase = result.phaseScores
      .filter((p) => p.method === result.primary)
      .sort((a, b) => b.confidence - a.confidence)[0];
    if (topPhase) setCurrentPhase(topPhase.phase);

    send({ type: 'MOVE_DETECTED', move: record, newState });
  }, [pushMove, updateDetection, setCurrentPhase, send]);

  useLiveMoveDetection(webcam.videoRef, liveOverlayRef, {
    enabled: isSolving && webcam.isReady,
    currentState,
    classifier: classifierRef.current,
    onMove: handleLiveMove,
  });

  // ── Scan handlers ──────────────────────────────────────────────────────────
  function handleCapture() {
    const s = takeScanSnapshot();
    if (!s) return;
    setPendingSnapshot(s);
    setLiveColors(s.colors);
    setScanStage('confirming');
  }

  function handleConfirm() {
    if (!pendingSnapshot) return;
    calibrateFromFaceScan(classifierRef.current, currentScanFace, pendingSnapshot.colors, pendingSnapshot.rawRgbs);

    const next = { ...scannedFaces, [currentScanFace]: pendingSnapshot.colors };
    setScannedFaces(next);
    setScanStage('detecting');
    setPendingSnapshot(null);
    setLiveColors(null);

    const nextFace = SCAN_ORDER.find((f) => !next[f]);
    if (!nextFace) {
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
    setPendingSnapshot(null);
    setLiveColors(null);
  }

  function handleReset() {
    send({ type: 'RESET' });
    resetCube(); resetSession(); resetFeedback();
    setScannedFaces({});
    setCurrentScanFace('U');
    setScanStage('detecting');
    setPendingSnapshot(null);
    setLiveColors(null);
    classifierRef.current = buildClassifier();
    router.replace('/');
  }

  const scannedFaceNames = SCAN_ORDER.filter((f) => scannedFaces[f]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white overflow-hidden">
      <Header onReset={handleReset} />

      <div className="flex flex-1 min-h-0">
        {/* ── Left: Webcam panel ── */}
        <div className="w-72 shrink-0 flex flex-col gap-3 p-3 border-r border-gray-800 bg-gray-900/50">
          {/* Video + overlay */}
          <div className="relative rounded-lg overflow-hidden bg-black aspect-[4/3] w-full">
            <video
              ref={webcam.videoRef}
              className="w-full h-full object-cover"
              muted
              playsInline
            />

            {/* Scan-phase overlay: single-face grid */}
            {isScanning && (
              <canvas
                ref={scanOverlayRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            )}

            {/* Solving-phase overlay: 3-face grid + motion bar */}
            {isSolving && (
              <canvas
                ref={liveOverlayRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            )}

            {/* Camera status */}
            {!webcam.isReady && !webcam.error && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80">
                <p className="text-gray-400 text-sm">Starting camera…</p>
              </div>
            )}
            {webcam.error && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                <div className="text-center text-red-400 px-4">
                  <p className="font-semibold text-sm">Camera error</p>
                  <p className="text-xs mt-1">{webcam.error}</p>
                </div>
              </div>
            )}
          </div>

          {/* Controls below video */}
          {machineState === 'methodSelected' && (
            <button
              onClick={() => send({ type: 'START_SCAN' })}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg font-medium transition-colors"
              disabled={!webcam.isReady}
            >
              {webcam.isReady ? 'Scan Cube' : 'Waiting for camera…'}
            </button>
          )}

          {isScanning && (
            <>
              <FaceScanOverlay
                currentFace={currentScanFace}
                scannedFaces={scannedFaceNames}
                detectedColors={liveColors}
              />
              <ScanControls
                currentFace={currentScanFace}
                scannedFaces={scannedFaceNames}
                pendingColors={scanStage === 'detecting' ? liveColors : (pendingSnapshot?.colors ?? null)}
                onCapture={handleCapture}
                onConfirm={handleConfirm}
                onRetake={handleRetake}
                onAbort={() => send({ type: 'SCAN_ABORTED' })}
                stage={scanStage}
              />
            </>
          )}

          {isSolving && (
            <div className="space-y-2">
              <p className="text-gray-400 text-xs leading-relaxed">
                Keep <strong className="text-white">U on top</strong>,{' '}
                <strong className="text-white">F toward camera</strong>,{' '}
                <strong className="text-white">R to the right</strong>.
                Moves are detected automatically after each one settles.
              </p>
              <button
                onClick={() => send({ type: 'MANUAL_COMPLETE' })}
                className="w-full py-2 bg-green-700 hover:bg-green-600 text-white rounded-lg text-sm transition-colors"
              >
                Done solving
              </button>
            </div>
          )}

          {isReviewing && (
            <p className="text-sm text-green-400 text-center">
              Solve complete — see feedback →
            </p>
          )}
        </div>

        {/* ── Center: 3D cube ── */}
        <div className="flex-1 min-w-0">
          <CubeScene className="w-full h-full" />
        </div>

        {/* ── Right: Feedback ── */}
        <div className="w-72 shrink-0 p-4 border-l border-gray-800 bg-gray-900/50 overflow-hidden">
          <FeedbackPanel />
        </div>
      </div>

      {/* Bottom: Move timeline */}
      <div className="border-t border-gray-800 bg-gray-900/50 shrink-0">
        <MoveTimeline />
      </div>
    </div>
  );
}
