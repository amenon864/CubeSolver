import { useRef, useEffect, useState, useCallback } from 'react';
import type { CubeColor } from '@/types/cube';
import { getFaceGrid, samplePatch } from '@/lib/color/colorDetector';
import { buildClassifier } from '@/lib/color/colorCalibration';
import type { ColorClassifier, RGB } from '@/lib/color/colorClassifier';

interface UseColorDetectionOptions {
  intervalMs?: number;
  enabled?: boolean;
  /** Number of frames to keep in the rolling buffer for mode voting */
  bufferSize?: number;
}

export interface FaceSnapshot {
  colors: CubeColor[];
  rawRgbs: RGB[];
}

/** Return the most frequent value in an array */
function mode(values: CubeColor[]): CubeColor {
  const counts: Partial<Record<CubeColor, number>> = {};
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
  return (Object.entries(counts) as [CubeColor, number][])
    .reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/** Given a 2D buffer (frames × stickers), pick the mode per sticker position */
function stableColors(buffer: CubeColor[][]): CubeColor[] {
  if (buffer.length === 0) return [];
  const n = buffer[0].length;
  return Array.from({ length: n }, (_, i) =>
    mode(buffer.map((frame) => frame[i]))
  );
}

export function useColorDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  {
    intervalMs = 150,   // sample fast, smoothing handles the noise
    enabled = true,
    bufferSize = 10,    // mode over last 10 readings ≈ 1.5s of history
  }: UseColorDetectionOptions = {},
) {
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const classifierRef = useRef<ColorClassifier>(buildClassifier());
  const bufferRef = useRef<CubeColor[][]>([]);
  const [detectedColors, setDetectedColors] = useState<CubeColor[] | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const captureSnapshot = useCallback((): FaceSnapshot | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;

    if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
    const canvas = offscreenRef.current;
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const regions   = getFaceGrid(canvas.width, canvas.height);

    const rawRgbs: RGB[]      = [];
    const rawColors: CubeColor[] = [];

    for (const region of regions) {
      const cx  = region.x * canvas.width;
      const cy  = region.y * canvas.height;
      const rgb = samplePatch(imageData, cx, cy, region.size);
      rawRgbs.push(rgb);
      rawColors.push(classifierRef.current.classify(rgb));
    }

    return { colors: rawColors, rawRgbs };
  }, [videoRef]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      bufferRef.current = [];
      return;
    }

    intervalRef.current = setInterval(() => {
      const s = captureSnapshot();
      if (!s) return;

      // Push into rolling buffer
      bufferRef.current.push(s.colors);
      if (bufferRef.current.length > bufferSize) bufferRef.current.shift();

      // Emit the per-position mode across all buffered readings
      setDetectedColors(stableColors(bufferRef.current));
    }, intervalMs);

    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [enabled, intervalMs, bufferSize, captureSnapshot]);

  /** Take a snapshot using the current stable (mode) colours */
  const snapshot = useCallback((): FaceSnapshot | null => {
    const s = captureSnapshot();
    if (!s) return null;
    // If buffer has readings, return mode colours rather than single-frame colours
    if (bufferRef.current.length >= 3) {
      return { colors: stableColors(bufferRef.current), rawRgbs: s.rawRgbs };
    }
    return s;
  }, [captureSnapshot]);

  return { detectedColors, snapshot, classifier: classifierRef.current };
}
