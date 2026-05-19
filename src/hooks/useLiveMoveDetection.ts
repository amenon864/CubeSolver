// Detects moves via webcam during solving:
// 1. Frame differencing detects when a move was made (motion → settle)
// 2. On settle, scans U/F/R faces (27 stickers)
// 3. Tests all 18 moves to find which matches the scanned partial state

import { useRef, useEffect, useCallback, useState } from 'react';
import type { CubeState, MoveNotation } from '@/types/cube';
import { computeMotionScore, MOTION_THRESHOLD, SETTLE_FRAMES } from '@/lib/color/motionDetector';
import { buildThreeFaceGrid, scanThreeFaces, drawThreeFaceOverlay, type ThreeFaceScan } from '@/lib/color/threeFaceDetector';
import { inferMoveFromPartialScan } from '@/lib/cube/partialStateInference';
import { buildClassifier } from '@/lib/color/colorCalibration';
import { COLOR_HEX } from '@/lib/cube/cubeUtils';
import type { ColorClassifier } from '@/lib/color/colorClassifier';

interface UseLiveMoveDetectionOptions {
  enabled: boolean;
  currentState: CubeState;
  onMove: (move: MoveNotation, newState: CubeState) => void;
  classifier?: ColorClassifier;
}

export function useLiveMoveDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  overlayRef: React.RefObject<HTMLCanvasElement | null>,
  options: UseLiveMoveDetectionOptions,
) {
  const { enabled, currentState, onMove } = options;

  const classifierRef = useRef<ColorClassifier>(options.classifier ?? buildClassifier());
  const prevImageDataRef = useRef<ImageData | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const settleCountRef = useRef(0);
  const motionSeenRef = useRef(false);
  const animRef = useRef<number | null>(null);
  const currentStateRef = useRef<CubeState>(currentState);
  const [lastScan, setLastScan] = useState<ThreeFaceScan | null>(null);
  const [motionScore, setMotionScore] = useState(0);

  // Keep currentStateRef in sync
  useEffect(() => { currentStateRef.current = currentState; }, [currentState]);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || video.readyState < 2) {
      animRef.current = requestAnimationFrame(tick);
      return;
    }

    // Maintain offscreen canvas
    if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
    const offscreen = offscreenRef.current;
    offscreen.width = video.videoWidth || 640;
    offscreen.height = video.videoHeight || 480;
    const ctx = offscreen.getContext('2d')!;
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);

    // Motion detection
    let score = 0;
    if (prevImageDataRef.current) {
      score = computeMotionScore(prevImageDataRef.current, imageData);
      setMotionScore(score);

      if (score > MOTION_THRESHOLD) {
        motionSeenRef.current = true;
        settleCountRef.current = 0;
      } else if (motionSeenRef.current) {
        settleCountRef.current++;

        // Cube has settled after a move — scan now
        if (settleCountRef.current === SETTLE_FRAMES) {
          motionSeenRef.current = false;
          settleCountRef.current = 0;

          const grid = buildThreeFaceGrid(offscreen.width, offscreen.height);
          const scan = scanThreeFaces(imageData, grid, classifierRef.current);
          setLastScan(scan);

          const result = inferMoveFromPartialScan(currentStateRef.current, scan);
          if (result) {
            onMove(result.move, result.newState);
          }
        }
      }
    }
    prevImageDataRef.current = imageData;

    // Draw overlay
    if (overlay) {
      overlay.width = offscreen.width;
      overlay.height = offscreen.height;
      const ovCtx = overlay.getContext('2d')!;
      ovCtx.clearRect(0, 0, overlay.width, overlay.height);

      // Motion indicator bar at top
      const barW = overlay.width * Math.min(score / MOTION_THRESHOLD, 1);
      ovCtx.fillStyle = score > MOTION_THRESHOLD ? '#ef4444aa' : '#22c55eaa';
      ovCtx.fillRect(0, 0, barW, 4);

      drawThreeFaceOverlay(ovCtx, overlay.width, overlay.height, lastScan, COLOR_HEX);
    }

    animRef.current = requestAnimationFrame(tick);
  }, [videoRef, overlayRef, onMove]);

  useEffect(() => {
    if (!enabled) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }
    animRef.current = requestAnimationFrame(tick);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [enabled, tick]);

  return { motionScore, lastScan, classifier: classifierRef.current };
}
