import { useRef, useEffect, useCallback, useState } from 'react';

interface UseWebcamOptions {
  width?: number;
  height?: number;
}

export function useWebcam({ width = 640, height = 480 }: UseWebcamOptions = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const start = useCallback(async () => {
    // Guard: not available during SSR or over plain HTTP on non-localhost
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(
        'Camera API unavailable. Open the app over HTTPS or on localhost.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width, height, facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsReady(true);
        setError(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera access denied';
      setError(msg);
    }
  }, [width, height]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsReady(false);
  }, []);

  useEffect(() => {
    return () => { stop(); };
  }, [stop]);

  return { videoRef, isReady, error, start, stop };
}
