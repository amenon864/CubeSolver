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
  active?: boolean;
  className?: string;
}

export function WebcamCapture({ onColors, showOverlay = true, active = true, className }: WebcamCaptureProps) {
  const { videoRef, isReady, error, start, stop } = useWebcam();
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const { detectedColors, snapshot } = useColorDetection(videoRef, { enabled: active && isReady });

  useEffect(() => {
    if (active) start(); else stop();
    return stop;
  }, [active]);

  // Draw overlay whenever detected colors change
  useEffect(() => {
    if (!showOverlay || !overlayRef.current || !isReady) return;
    const canvas = overlayRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const video = videoRef.current;
    if (video) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGridOverlay(ctx, canvas, detectedColors, COLOR_HEX);
  }, [detectedColors, showOverlay, isReady]);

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
      {/* Hidden video element */}
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        muted
        playsInline
      />
      {/* Overlay canvas */}
      {showOverlay && (
        <canvas
          ref={overlayRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
          <p className="text-gray-400 text-sm">Starting camera...</p>
        </div>
      )}
    </div>
  );
}
