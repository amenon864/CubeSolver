import { colord } from 'colord';
import type { CubeColor } from '@/types/cube';

export interface HSV { h: number; s: number; v: number }
export interface RGB { r: number; g: number; b: number }

// Default HSV centroids for each cube color under neutral lighting
// These are overridden after calibration
const DEFAULT_CENTROIDS: Record<CubeColor, HSV> = {
  W: { h: 0,   s: 0.05, v: 0.95 },
  Y: { h: 55,  s: 0.85, v: 0.95 },
  R: { h: 5,   s: 0.90, v: 0.80 },
  O: { h: 22,  s: 0.92, v: 0.92 },
  G: { h: 130, s: 0.80, v: 0.70 },
  B: { h: 220, s: 0.85, v: 0.75 },
};

export class ColorClassifier {
  private centroids: Record<CubeColor, HSV>;

  constructor(centroids?: Partial<Record<CubeColor, HSV>>) {
    this.centroids = { ...DEFAULT_CENTROIDS, ...centroids };
  }

  classify(rgb: RGB): CubeColor {
    const hsv = rgbToHsv(rgb);
    let best: CubeColor = 'W';
    let bestDist = Infinity;

    for (const [color, centroid] of Object.entries(this.centroids) as [CubeColor, HSV][]) {
      const dist = hsvDistance(hsv, centroid);
      if (dist < bestDist) {
        bestDist = dist;
        best = color;
      }
    }
    return best;
  }

  updateCentroid(color: CubeColor, samples: RGB[]) {
    if (samples.length === 0) return;
    const hsvSamples = samples.map(rgbToHsv);
    this.centroids[color] = averageHsv(hsvSamples);
  }

  getCentroids(): Record<CubeColor, HSV> {
    return { ...this.centroids };
  }
}

export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = h * 60;
    if (h < 0) h += 360;
  }
  return { h, s, v };
}

// Weighted HSV distance: hue matters more for chromatic colors, value for white
function hsvDistance(a: HSV, b: HSV): number {
  // Circular hue distance
  let dh = Math.abs(a.h - b.h);
  if (dh > 180) dh = 360 - dh;
  const ds = Math.abs(a.s - b.s);
  const dv = Math.abs(a.v - b.v);

  // If both have low saturation, hue is meaningless — weight value heavily
  const satWeight = Math.max(a.s, b.s);
  return (dh / 180) * 2 * satWeight + ds * 1.5 + dv * 0.5;
}

function averageHsv(hsvs: HSV[]): HSV {
  // Average hue using circular mean
  let sinSum = 0, cosSum = 0;
  let sSum = 0, vSum = 0;
  for (const { h, s, v } of hsvs) {
    sinSum += Math.sin((h * Math.PI) / 180);
    cosSum += Math.cos((h * Math.PI) / 180);
    sSum += s;
    vSum += v;
  }
  const h = (Math.atan2(sinSum / hsvs.length, cosSum / hsvs.length) * 180) / Math.PI;
  return { h: h < 0 ? h + 360 : h, s: sSum / hsvs.length, v: vSum / hsvs.length };
}
