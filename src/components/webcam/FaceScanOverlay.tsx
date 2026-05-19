'use client';
import type { FaceName, CubeColor } from '@/types/cube';
import { COLOR_HEX, FACE_DISPLAY_NAMES, SCAN_ORDER } from '@/lib/cube/cubeUtils';

interface FaceScanOverlayProps {
  currentFace: FaceName;
  scannedFaces: FaceName[];
  detectedColors: CubeColor[] | null;
}

export function FaceScanOverlay({ currentFace, scannedFaces, detectedColors }: FaceScanOverlayProps) {
  return (
    <div className="space-y-3">
      {/* Face progress pills */}
      <div className="flex gap-2 flex-wrap">
        {SCAN_ORDER.map((face) => (
          <div
            key={face}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              scannedFaces.includes(face)
                ? 'bg-green-600 text-white'
                : face === currentFace
                ? 'bg-blue-500 text-white ring-2 ring-blue-300'
                : 'bg-gray-700 text-gray-400'
            }`}
          >
            {FACE_DISPLAY_NAMES[face]}
          </div>
        ))}
      </div>

      {/* Detected color preview */}
      {detectedColors && detectedColors.length === 9 && (
        <div className="space-y-1">
          <p className="text-xs text-gray-400">Detected colors:</p>
          <div className="grid grid-cols-3 gap-1 w-24">
            {detectedColors.map((color, i) => (
              <div
                key={i}
                className="w-7 h-7 rounded border border-gray-600"
                style={{ background: COLOR_HEX[color] }}
                title={color}
              />
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-gray-300">
        Point camera at the <span className="font-semibold text-blue-400">{FACE_DISPLAY_NAMES[currentFace]}</span> face,
        align it with the grid, then click <em>Capture</em>.
      </p>
    </div>
  );
}
