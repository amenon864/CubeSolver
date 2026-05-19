// Frame differencing: detect when the cube has settled after a move.
// Returns a score 0–1 where 0 = no motion, 1 = full motion.

export function computeMotionScore(
  prev: ImageData,
  curr: ImageData,
  sampleStep = 8, // check every Nth pixel for speed
): number {
  const n = Math.floor(prev.data.length / 4);
  let diffSum = 0;
  let count = 0;

  for (let i = 0; i < n; i += sampleStep) {
    const off = i * 4;
    const dr = Math.abs(curr.data[off]     - prev.data[off]);
    const dg = Math.abs(curr.data[off + 1] - prev.data[off + 1]);
    const db = Math.abs(curr.data[off + 2] - prev.data[off + 2]);
    diffSum += (dr + dg + db) / 3;
    count++;
  }

  return count > 0 ? diffSum / (count * 255) : 0;
}

export const MOTION_THRESHOLD = 0.015; // fraction of avg pixel change that counts as "moving"
export const SETTLE_FRAMES = 4;        // consecutive below-threshold frames before we call it settled
