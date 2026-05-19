import { useRef, useEffect, useState, useCallback } from 'react';
import type { CubeColor } from '@/types/cube';
import { detectFaceColors, getFaceGrid, samplePatch } from '@/lib/color/colorDetector';
import { buildClassifier } from '@/lib/color/colorCalibration';
import type { ColorClassifier, RGB } from '@/lib/color/colorClassifier';

interface UseColorDetectionOptions {
  intervalMs?: number;
  enabled?: boolean;
}

export interface FaceSnapshot {
  colors: CubeColor[];
  rawRgbs: RGB[];
}

export function useColorDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  { intervalMs = 500, enabled = true }: UseColorDetectionOptions = {},
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const classifierRef = useRef<ColorClassifier>(buildClassifier());
  const [detectedColors, setDetectedColors] = useState<CubeColor[] | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const captureSnapshot = useCallback((): FaceSnapshot | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;

    if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const regions = getFaceGrid(canvas.width, canvas.height);

    const colors: CubeColor[] = [];
    const rawRgbs: RGB[] = [];

    for (const region of regions) {
      const cx = region.x * canvas.width;
      const cy = region.y * canvas.height;
      const rgb = samplePatch(imageData, cx, cy, region.size);
      rawRgbs.push(rgb);
      colors.push(classifierRef.current.classify(rgb));
    }

    return { colors, rawRgbs };
  }, [videoRef]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      const snapshot = captureSnapshot();
      if (snapshot) setDetectedColors(snapshot.colors);
    }, intervalMs);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [enabled, intervalMs, captureSnapshot]);

  const snapshot = useCallback((): FaceSnapshot | null => captureSnapshot(), [captureSnapshot]);

  return { detectedColors, canvasRef, snapshot, classifier: classifierRef.current };
}
