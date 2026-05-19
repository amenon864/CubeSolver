// Scans the 3 visible faces (U, F, R) from a single camera frame.
// Layout on canvas:
//
//        [  U face  ]
//   [  F face  ][ R face ]
//
// The user holds the cube so the top face is at the top, front is facing
// camera, and right face is to the right — a natural solving grip.

import type { CubeColor } from '@/types/cube';
import type { ColorClassifier, RGB } from './colorClassifier';
import { samplePatch } from './colorDetector';

export interface ThreeFaceGrid {
  U: { cx: number; cy: number }[];  // 9 sample points for U face
  F: { cx: number; cy: number }[];  // 9 sample points for F face
  R: { cx: number; cy: number }[];  // 9 sample points for R face
}

// Build the 3-face sample grid.
// Returns absolute pixel coordinates for each of the 27 sticker centers.
// gridFraction: how much of the shorter canvas dimension the face grid should occupy.
export function buildThreeFaceGrid(
  canvasW: number,
  canvasH: number,
  gridFraction = 0.28,
): ThreeFaceGrid {
  const shorter = Math.min(canvasW, canvasH);
  const faceSize = shorter * gridFraction;   // pixel size of one face square
  const cell = faceSize / 3;

  // Anchor: the meeting corner of U/F/R is at the center of the canvas
  const cx = canvasW / 2;
  const cy = canvasH / 2;

  function faceSamples(topLeftX: number, topLeftY: number) {
    const pts: { cx: number; cy: number }[] = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        pts.push({
          cx: topLeftX + col * cell + cell / 2,
          cy: topLeftY + row * cell + cell / 2,
        });
      }
    }
    return pts;
  }

  // U face: directly above F, centered horizontally with F
  // F face: left half of center area
  // R face: right half of center area
  const gap = 4; // small gap between faces

  return {
    U: faceSamples(cx - faceSize / 2, cy - faceSize - gap),
    F: faceSamples(cx - faceSize - gap / 2, cy),
    R: faceSamples(cx + gap / 2, cy),
  };
}

export interface ThreeFaceScan {
  U: CubeColor[];
  F: CubeColor[];
  R: CubeColor[];
}

export function scanThreeFaces(
  imageData: ImageData,
  grid: ThreeFaceGrid,
  classifier: ColorClassifier,
  patchSize = 6,
): ThreeFaceScan {
  function scanFace(pts: { cx: number; cy: number }[]): CubeColor[] {
    return pts.map((pt) => {
      const rgb = samplePatch(imageData, pt.cx, pt.cy, patchSize);
      return classifier.classify(rgb);
    });
  }

  return {
    U: scanFace(grid.U),
    F: scanFace(grid.F),
    R: scanFace(grid.R),
  };
}

// Draw the 3-face overlay onto a canvas
export function drawThreeFaceOverlay(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scan: ThreeFaceScan | null,
  colorHex: Record<CubeColor, string>,
) {
  const shorter = Math.min(canvasW, canvasH);
  const gridFraction = 0.28;
  const faceSize = shorter * gridFraction;
  const cell = faceSize / 3;
  const cx = canvasW / 2;
  const cy = canvasH / 2;
  const gap = 4;

  const faces: { label: string; topLeftX: number; topLeftY: number; colors: CubeColor[] | null }[] = [
    { label: 'U', topLeftX: cx - faceSize / 2, topLeftY: cy - faceSize - gap,  colors: scan?.U ?? null },
    { label: 'F', topLeftX: cx - faceSize - gap / 2, topLeftY: cy,              colors: scan?.F ?? null },
    { label: 'R', topLeftX: cx + gap / 2,            topLeftY: cy,              colors: scan?.R ?? null },
  ];

  ctx.save();
  for (const face of faces) {
    const { label, topLeftX: tlx, topLeftY: tly, colors } = face;

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = tlx + col * cell;
        const y = tly + row * cell;
        const idx = row * 3 + col;

        // Fill with detected color
        if (colors) {
          ctx.fillStyle = colorHex[colors[idx]] + '70';
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }

        // Cell border
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }

    // Face label
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `bold ${Math.round(cell * 0.45)}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(label, tlx + faceSize / 2, tly - 4);
  }

  // Instructions
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Hold cube: U on top, F facing camera, R to the right', canvasW / 2, canvasH - 10);

  ctx.restore();
}
