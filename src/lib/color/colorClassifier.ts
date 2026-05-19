import type { CubeColor } from '@/types/cube';

export interface HSV { h: number; s: number; v: number }
export interface RGB { r: number; g: number; b: number }

// Default centroids. These are immediately overridden after the first scan.
// Values are just rough starting points so classification doesn't crash before calibration.
const DEFAULT_CENTROIDS: Record<CubeColor, HSV> = {
  W: { h: 0,   s: 0.06, v: 0.92 },
  Y: { h: 55,  s: 0.88, v: 0.93 },
  R: { h: 4,   s: 0.90, v: 0.78 },
  O: { h: 24,  s: 0.93, v: 0.90 },
  G: { h: 128, s: 0.82, v: 0.68 },
  B: { h: 218, s: 0.88, v: 0.74 },
};

export class ColorClassifier {
  private centroids: Record<CubeColor, HSV>;

  constructor(centroids?: Partial<Record<CubeColor, HSV>>) {
    this.centroids = { ...DEFAULT_CENTROIDS, ...centroids };
  }

  classify(rgb: RGB): CubeColor {
    const hsv = rgbToHsv(rgb);

    // White: high value, low saturation — hue is irrelevant
    if (hsv.v > 0.78 && hsv.s < 0.20) return 'W';

    let best: CubeColor = 'W';
    let bestDist = Infinity;

    for (const [color, centroid] of Object.entries(this.centroids) as [CubeColor, HSV][]) {
      if (color === 'W') continue; // already handled above
      const dist = hsvDistance(hsv, centroid);
      if (dist < bestDist) {
        bestDist = dist;
        best = color;
      }
    }
    return best;
  }

  // Update a single centroid by averaging new samples with existing centroid (EMA)
  updateCentroid(color: CubeColor, samples: RGB[], alpha = 0.7) {
    if (samples.length === 0) return;
    const newHsv = averageHsv(samples.map(rgbToHsv));
    const old = this.centroids[color];
    this.centroids[color] = {
      h: circularLerp(old.h, newHsv.h, alpha),
      s: old.s * (1 - alpha) + newHsv.s * alpha,
      v: old.v * (1 - alpha) + newHsv.v * alpha,
    };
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
    if (max === rn)      h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else                 h = (rn - gn) / d + 4;
    h = h * 60;
    if (h < 0) h += 360;
  }
  return { h, s, v };
}

// Weighted HSV distance. Hue is circular and only meaningful for chromatic colors.
function hsvDistance(a: HSV, b: HSV): number {
  // Circular hue distance
  let dh = Math.abs(a.h - b.h);
  if (dh > 180) dh = 360 - dh;

  const ds = Math.abs(a.s - b.s);
  const dv = Math.abs(a.v - b.v);

  // For low-saturation colors, hue is noise — down-weight it
  const hueMask = Math.min(a.s, b.s);
  return (dh / 180) * 2.0 * hueMask + ds * 1.5 + dv * 0.8;
}

function averageHsv(hsvs: HSV[]): HSV {
  // Circular mean for hue
  let sinSum = 0, cosSum = 0, sSum = 0, vSum = 0;
  for (const { h, s, v } of hsvs) {
    sinSum += Math.sin((h * Math.PI) / 180);
    cosSum += Math.cos((h * Math.PI) / 180);
    sSum += s;
    vSum += v;
  }
  const n = hsvs.length;
  const h = (Math.atan2(sinSum / n, cosSum / n) * 180) / Math.PI;
  return { h: h < 0 ? h + 360 : h, s: sSum / n, v: vSum / n };
}

function circularLerp(from: number, to: number, t: number): number {
  let diff = to - from;
  if (diff > 180)  diff -= 360;
  if (diff < -180) diff += 360;
  let result = from + diff * t;
  if (result < 0)   result += 360;
  if (result > 360) result -= 360;
  return result;
}
