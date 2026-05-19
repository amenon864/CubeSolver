import type { CubeColor, FaceName } from '@/types/cube';
import { ColorClassifier, type RGB } from './colorClassifier';

const SESSION_KEY = 'cubesolver_calibration';

export interface CalibrationData {
  centroids: Record<CubeColor, { h: number; s: number; v: number }>;
  calibratedAt: number;
}

// Standard center colors per face (WCA orientation)
export const FACE_CENTER_COLOR: Record<FaceName, CubeColor> = {
  U: 'W', D: 'Y', F: 'G', B: 'B', R: 'R', L: 'O',
};

// After a face scan is confirmed, update the classifier's centroid for the
// face's known center color using the center sticker's raw RGB, and update
// other centroids from the non-center stickers using the current best guess.
export function calibrateFromFaceScan(
  classifier: ColorClassifier,
  face: FaceName,
  scanColors: CubeColor[],  // 9 classified colors for this face
  rawRgbs: RGB[],           // 9 raw RGB samples for this face
) {
  const centerColor = FACE_CENTER_COLOR[face];

  // Use center sticker (index 4) as the ground truth for this color
  const centerRgb = rawRgbs[4];
  if (centerRgb) {
    classifier.updateCentroid(centerColor, [centerRgb], 0.8);
  }

  // For non-center positions, group raw RGBs by their classified color
  // and do a softer centroid update (lower alpha — less certain)
  const colorGroups = new Map<CubeColor, RGB[]>();
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    const c = scanColors[i];
    const group = colorGroups.get(c) ?? [];
    group.push(rawRgbs[i]);
    colorGroups.set(c, group);
  }
  for (const [color, rgbs] of colorGroups) {
    if (rgbs.length >= 2) {
      classifier.updateCentroid(color, rgbs, 0.3);
    }
  }

  saveCalibration(classifier);
}

export function saveCalibration(classifier: ColorClassifier) {
  try {
    const data: CalibrationData = {
      centroids: classifier.getCentroids(),
      calibratedAt: Date.now(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch {}
}

export function loadCalibration(): CalibrationData | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CalibrationData;
  } catch {
    return null;
  }
}

export function buildClassifier(): ColorClassifier {
  const saved = loadCalibration();
  if (saved) return new ColorClassifier(saved.centroids);
  return new ColorClassifier();
}
