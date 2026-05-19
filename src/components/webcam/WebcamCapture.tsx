'use client';
import { useEffect, useRef } from 'react';
import { useWebcam } from '@/hooks/useWebcam';
import { useColorDetection } from '@/hooks/useColorDetection';
import { drawGridOverlay } from '@/lib/color/colorDetector';
import { COLOR_HEX } from '@/lib/cube/cubeUtils';
import type { CubeColor } from '@/types/cube';

interface WebcamCaptureProps {
  onColors?: (colors: CubeColor[]) => void;
  showOverlay?: boolean;
  /** If provided, live-detection hook will draw into this canvas instead */
  externalOverlayRef?: React.RefObject<HTMLCanvasElement | null>;
  active?: boolean;
  className?: string;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export function WebcamCapture({
  onColors,
  showOverlay = true,
  externalOverlayRef,
  active = true,
  className,
  videoRef: externalVideoRef,
}: WebcamCaptureProps) {
  const internal = useWebcam();
  const videoRef = externalVideoRef ?? internal.videoRef;
  const { isReady, error, start, stop } = internal;

  const internalOverlayRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = externalOverlayRef ?? internalOverlayRef;

  const { detectedColors } = useColorDetection(videoRef, { enabled: showOverlay && active && isReady });

  useEffect(() => {
    if (active) start(); else stop();
    return stop;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Draw the single-face scan grid overlay (only during scanning, not solving)
  useEffect(() => {
    if (!showOverlay || externalOverlayRef || !overlayRef.current || !isReady) return;
    const canvas = overlayRef.current as HTMLCanvasElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const video = videoRef.current;
    if (video) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGridOverlay(ctx, canvas, detectedColors, COLOR_HEX);
  }, [detectedColors, showOverlay, externalOverlayRef, isReady, overlayRef, videoRef]);

  useEffect(() => {
    if (detectedColors) onColors?.(detectedColors);
  }, [detectedColors, onColors]);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-gray-900 rounded-lg ${className}`}>
        <div className="text-center text-red-400 p-4">
          <p className="font-semibold">Camera Error</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg overflow-hidden bg-black ${className}`}>
      <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
      <canvas
        ref={overlayRef as React.RefObject<HTMLCanvasElement>}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <p className="text-gray-400 text-sm">Starting camera…</p>
        </div>
      )}
    </div>
  );
}
