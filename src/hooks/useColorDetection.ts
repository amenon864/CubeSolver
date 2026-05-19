import { useRef, useEffect, useState, useCallback } from 'react';
import type { CubeColor } from '@/types/cube';
import { detectFaceColors } from '@/lib/color/colorDetector';
import { buildClassifier } from '@/lib/color/colorCalibration';
import type { ColorClassifier } from '@/lib/color/colorClassifier';

interface UseColorDetectionOptions {
  intervalMs?: number;
  enabled?: boolean;
}

export function useColorDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  { intervalMs = 500, enabled = true }: UseColorDetectionOptions = {},
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const classifierRef = useRef<ColorClassifier>(buildClassifier());
  const [detectedColors, setDetectedColors] = useState<CubeColor[] | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const captureFrame = useCallback((): CubeColor[] | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0);
    return detectFaceColors(ctx, canvas, classifierRef.current);
  }, [videoRef]);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      const colors = captureFrame();
      if (colors) setDetectedColors(colors);
    }, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, intervalMs, captureFrame]);

  const snapshot = useCallback((): CubeColor[] | null => {
    return captureFrame();
  }, [captureFrame]);

  return { detectedColors, canvasRef, snapshot, classifier: classifierRef.current };
}
