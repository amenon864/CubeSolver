import type { CubeColor } from '@/types/cube';
import { ColorClassifier, type RGB } from './colorClassifier';

const SESSION_KEY = 'cubesolver_calibration';

export interface CalibrationData {
  centroids: Record<CubeColor, { h: number; s: number; v: number }>;
  calibratedAt: number;
}

export function saveCalibration(classifier: ColorClassifier) {
  const data: CalibrationData = {
    centroids: classifier.getCentroids(),
    calibratedAt: Date.now(),
  };
  try {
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
