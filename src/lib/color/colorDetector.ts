import type { CubeColor } from '@/types/cube';
import { ColorClassifier, type RGB } from './colorClassifier';

// 3x3 grid sample positions relative to the center of the video feed
// Each position is [x_offset_fraction, y_offset_fraction] from center
// Face is assumed to occupy a square ~50% of the smaller dimension

export interface DetectionRegion {
  x: number;  // 0..1 fraction of canvas width
  y: number;  // 0..1 fraction of canvas height
  size: number; // sample patch size in pixels
}

// Generate the 9 sample regions for a face grid centered at (cx, cy)
// gridSize: fraction of the smaller dimension that the face occupies
export function getFaceGrid(
  canvasWidth: number,
  canvasHeight: number,
  gridSize = 0.45,
): DetectionRegion[] {
  const shorter = Math.min(canvasWidth, canvasHeight);
  const cellSize = (shorter * gridSize) / 3;
  // Sample only the inner 25% of each cell to avoid sticker borders
  const patchSize = Math.max(4, Math.floor(cellSize * 0.25));

  const startX = canvasWidth / 2 - (cellSize * 1.5);
  const startY = canvasHeight / 2 - (cellSize * 1.5);

  const regions: DetectionRegion[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      regions.push({
        x: (startX + col * cellSize + cellSize / 2) / canvasWidth,
        y: (startY + row * cellSize + cellSize / 2) / canvasHeight,
        size: patchSize,
      });
    }
  }
  return regions;
}

// Sample average RGB from a patch centered at (x, y) in imageData
export function samplePatch(
  imageData: ImageData,
  cx: number,
  cy: number,
  patchSize: number,
): RGB {
  const half = Math.floor(patchSize / 2);
  let r = 0, g = 0, b = 0, count = 0;

  for (let dy = -half; dy <= half; dy++) {
    for (let dx = -half; dx <= half; dx++) {
      const px = Math.round(cx + dx);
      const py = Math.round(cy + dy);
      if (px < 0 || px >= imageData.width || py < 0 || py >= imageData.height) continue;
      const i = (py * imageData.width + px) * 4;
      r += imageData.data[i];
      g += imageData.data[i + 1];
      b += imageData.data[i + 2];
      count++;
    }
  }
  if (count === 0) return { r: 0, g: 0, b: 0 };
  return { r: r / count, g: g / count, b: b / count };
}

// Detect all 9 sticker colors from a canvas frame
export function detectFaceColors(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  classifier: ColorClassifier,
): CubeColor[] {
  const regions = getFaceGrid(canvas.width, canvas.height);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const colors: CubeColor[] = [];

  for (const region of regions) {
    const cx = region.x * canvas.width;
    const cy = region.y * canvas.height;
    const rgb = samplePatch(imageData, cx, cy, region.size);
    colors.push(classifier.classify(rgb));
  }
  return colors;
}

// Draw the grid overlay onto a canvas (for FaceScanOverlay)
export function drawGridOverlay(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  detectedColors: CubeColor[] | null,
  colorHex: Record<CubeColor, string>,
) {
  const regions = getFaceGrid(canvas.width, canvas.height);
  const shorter = Math.min(canvas.width, canvas.height);
  const cellSize = (shorter * 0.45) / 3;

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;

  regions.forEach((region, i) => {
    const cx = region.x * canvas.width;
    const cy = region.y * canvas.height;
    const half = cellSize / 2 - 2;

    // Cell border
    ctx.strokeRect(cx - half, cy - half, cellSize - 4, cellSize - 4);

    // Fill with detected color (semi-transparent)
    if (detectedColors && detectedColors[i]) {
      ctx.fillStyle = colorHex[detectedColors[i]] + '60';
      ctx.fillRect(cx - half, cy - half, cellSize - 4, cellSize - 4);
    }
  });

  ctx.restore();
}
