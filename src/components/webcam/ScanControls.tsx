'use client';
import type { FaceName, CubeColor } from '@/types/cube';
import { SCAN_ORDER, FACE_DISPLAY_NAMES } from '@/lib/cube/cubeUtils';

interface ScanControlsProps {
  currentFace: FaceName;
  scannedFaces: FaceName[];
  pendingColors: CubeColor[] | null;
  onCapture: () => void;
  onConfirm: () => void;
  onRetake: () => void;
  onAbort: () => void;
  stage: 'detecting' | 'confirming';
}

export function ScanControls({
  currentFace,
  scannedFaces,
  pendingColors,
  onCapture,
  onConfirm,
  onRetake,
  onAbort,
  stage,
}: ScanControlsProps) {
  const remaining = SCAN_ORDER.filter((f) => !scannedFaces.includes(f) && f !== currentFace);

  return (
    <div className="flex flex-col gap-3">
      {stage === 'detecting' ? (
        <button
          onClick={onCapture}
          disabled={!pendingColors}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg font-medium transition-colors"
        >
          Capture {FACE_DISPLAY_NAMES[currentFace]}
        </button>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors"
          >
            {scannedFaces.length + 1 >= SCAN_ORDER.length ? 'Done' : 'Next Face'}
          </button>
          <button
            onClick={onRetake}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
          >
            Retake
          </button>
        </div>
      )}

      <button
        onClick={onAbort}
        className="text-xs text-gray-500 hover:text-gray-300 underline"
      >
        Cancel scan
      </button>
    </div>
  );
}
