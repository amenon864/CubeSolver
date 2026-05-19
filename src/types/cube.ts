export type CubeColor = 'W' | 'R' | 'G' | 'Y' | 'O' | 'B';
export type FaceName = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

// 54-element flat array: 9 stickers per face, order: U R F D L B
// Indices 0-8: U face, 9-17: R face, 18-26: F face, 27-35: D face, 36-44: L face, 45-53: B face
// Within each face, stickers are row-major: top-left to bottom-right
export type CubeState = CubeColor[];

export type MoveNotation =
  | 'U' | "U'" | 'U2'
  | 'D' | "D'" | 'D2'
  | 'R' | "R'" | 'R2'
  | 'L' | "L'" | 'L2'
  | 'F' | "F'" | 'F2'
  | 'B' | "B'" | 'B2'
  | 'M' | "M'" | 'M2'
  | 'E' | "E'" | 'E2'
  | 'S' | "S'" | 'S2';

export interface MoveRecord {
  move: MoveNotation;
  timestamp: number;
  stateBefore: CubeState;
  stateAfter: CubeState;
  phaseAtTime: string;
}
