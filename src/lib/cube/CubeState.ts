import type { CubeColor, CubeState, FaceName, MoveNotation } from '@/types/cube';

export const FACE_OFFSET: Record<FaceName, number> = {
  U: 0, R: 9, F: 18, D: 27, L: 36, B: 45,
};

// Solved state: each face is a single color
// U=White, R=Red, F=Green, D=Yellow, L=Orange, B=Blue
export function solvedState(): CubeState {
  return [
    ...Array(9).fill('W'), // U
    ...Array(9).fill('R'), // R
    ...Array(9).fill('G'), // F
    ...Array(9).fill('Y'), // D
    ...Array(9).fill('O'), // L
    ...Array(9).fill('B'), // B
  ] as CubeColor[];
}

export function cloneState(state: CubeState): CubeState {
  return [...state] as CubeState;
}

export function isSolved(state: CubeState): boolean {
  for (let face = 0; face < 6; face++) {
    const base = face * 9;
    const center = state[base + 4];
    for (let i = 0; i < 9; i++) {
      if (state[base + i] !== center) return false;
    }
  }
  return true;
}

export function getFaceColors(state: CubeState, face: FaceName): CubeColor[] {
  const off = FACE_OFFSET[face];
  return state.slice(off, off + 9) as CubeColor[];
}

// Permutation tables: each array maps "new index ← old index"
// Indices are into the 54-element state array
// Generated from standard WCA orientation: U on top, F facing you

function rotateFaceCW(base: number): [number[], number[]] {
  // Source positions for a face rotating clockwise
  // 0 1 2      6 3 0
  // 3 4 5  =>  7 4 1
  // 6 7 8      8 5 2
  const src = [base + 6, base + 3, base + 0, base + 7, base + 4, base + 1, base + 8, base + 5, base + 2];
  const dst = [base + 0, base + 1, base + 2, base + 3, base + 4, base + 5, base + 6, base + 7, base + 8];
  return [dst, src];
}

function rotateFaceCCW(base: number): [number[], number[]] {
  // 0 1 2      2 5 8
  // 3 4 5  =>  1 4 7
  // 6 7 8      0 3 6
  const src = [base + 2, base + 5, base + 8, base + 1, base + 4, base + 7, base + 0, base + 3, base + 6];
  const dst = [base + 0, base + 1, base + 2, base + 3, base + 4, base + 5, base + 6, base + 7, base + 8];
  return [dst, src];
}

// Build a permutation cycle as [dst[], src[]] pairs
// Each cycle: dst[i] ← src[i]
type Cycle = [number[], number[]];

// Apply permutation: new[dst[i]] = old[src[i]]
function applyPermutation(state: CubeState, cycles: Cycle[]): CubeState {
  const next = cloneState(state);
  for (const [dst, src] of cycles) {
    for (let i = 0; i < dst.length; i++) {
      next[dst[i]] = state[src[i]];
    }
  }
  return next;
}

// ─── U move ─────────────────────────────────────────────────────────────────
// Rotates U face CW; top row of F→R→B→L cycles

const U_CW: Cycle[] = [
  rotateFaceCW(FACE_OFFSET.U),
  // F top row → R top row → B top row → L top row (→ F)
  [[9, 10, 11], [18, 19, 20]],  // R top ← F top
  [[45, 46, 47], [9, 10, 11]],  // B top ← R top  (B is mirrored: B[0]=right of B)
  [[36, 37, 38], [45, 46, 47]], // L top ← B top
  [[18, 19, 20], [36, 37, 38]], // F top ← L top
];

// B face top row from U's perspective maps to B indices 2,1,0 (B is reversed)
// Corrected U move cycles:
const U_MOVE_DST = [
  // face rotate
  0, 1, 2, 3, 4, 5, 6, 7, 8,
  // R[0,1,2] ← F[0,1,2]
  9, 10, 11,
  // B[2,1,0] ← R[0,1,2]  (B top-right = R[0])
  47, 46, 45,
  // L[0,1,2] ← B[2,1,0]
  36, 37, 38,
  // F[0,1,2] ← L[0,1,2]
  18, 19, 20,
];
const U_MOVE_SRC = [
  6, 3, 0, 7, 4, 1, 8, 5, 2,
  18, 19, 20,
  9, 10, 11,
  47, 46, 45,
  36, 37, 38,
];

// ─── Move application ────────────────────────────────────────────────────────

// Full permutation tables for all moves
// Format: [dst indices], [src indices] - parallel arrays
interface MovePerm { dst: number[]; src: number[] }

function buildMovePerm(dst: number[], src: number[]): MovePerm {
  return { dst, src };
}

function applyMovePerm(state: CubeState, { dst, src }: MovePerm): CubeState {
  const next = cloneState(state);
  for (let i = 0; i < dst.length; i++) {
    next[dst[i]] = state[src[i]];
  }
  return next;
}

// Face rotation helpers
function faceRotCW(base: number): { dst: number[]; src: number[] } {
  return {
    dst: [base, base+1, base+2, base+3, base+4, base+5, base+6, base+7, base+8],
    src: [base+6, base+3, base+0, base+7, base+4, base+1, base+8, base+5, base+2],
  };
}
function faceRotCCW(base: number): { dst: number[]; src: number[] } {
  return {
    dst: [base, base+1, base+2, base+3, base+4, base+5, base+6, base+7, base+8],
    src: [base+2, base+5, base+8, base+1, base+4, base+7, base+0, base+3, base+6],
  };
}
function faceRot180(base: number): { dst: number[]; src: number[] } {
  return {
    dst: [base, base+1, base+2, base+3, base+4, base+5, base+6, base+7, base+8],
    src: [base+8, base+7, base+6, base+5, base+4, base+3, base+2, base+1, base+0],
  };
}

function mergePerm(...perms: { dst: number[]; src: number[] }[]): MovePerm {
  const dst: number[] = [];
  const src: number[] = [];
  for (const p of perms) {
    dst.push(...p.dst);
    src.push(...p.src);
  }
  return { dst, src };
}

// U: U=0-8, R=9-17, F=18-26, D=27-35, L=36-44, B=45-53
// U CW: U face rotates CW, F[0,1,2]→R[0,1,2], R[0,1,2]→B[8,7,6], B[8,7,6]→L[0,1,2], L[0,1,2]→F[0,1,2]
const U_PERM = mergePerm(
  faceRotCW(0),
  { dst: [9, 10, 11], src: [18, 19, 20] },
  { dst: [47, 46, 45], src: [9, 10, 11] },
  { dst: [36, 37, 38], src: [47, 46, 45] },
  { dst: [18, 19, 20], src: [36, 37, 38] },
);

// D CW: D face rotates CW, F[6,7,8]→L[6,7,8], L[6,7,8]→B[2,1,0], B[2,1,0]→R[6,7,8], R[6,7,8]→F[6,7,8]
const D_PERM = mergePerm(
  faceRotCW(27),
  { dst: [36, 37, 38].map(i => i + 6), src: [18, 19, 20].map(i => i + 6) },
  { dst: [47, 46, 45], src: [42, 43, 44] },
  { dst: [9, 10, 11].map(i => i + 6), src: [47, 46, 45] },
  { dst: [18, 19, 20].map(i => i + 6), src: [15, 16, 17] },
);

// R CW: R face rotates CW, F[2,5,8]→D[2,5,8], D[2,5,8]→B[6,3,0], B[6,3,0]→U[2,5,8], U[2,5,8]→F[2,5,8]
const R_PERM = mergePerm(
  faceRotCW(9),
  { dst: [27+2, 27+5, 27+8], src: [18+2, 18+5, 18+8] },
  { dst: [45+6, 45+3, 45+0], src: [27+2, 27+5, 27+8] },
  { dst: [0+2, 0+5, 0+8], src: [45+6, 45+3, 45+0] },
  { dst: [18+2, 18+5, 18+8], src: [0+2, 0+5, 0+8] },
);

// L CW: L face rotates CW, F[0,3,6]→U[0,3,6], U[0,3,6]→B[8,5,2], B[8,5,2]→D[0,3,6], D[0,3,6]→F[0,3,6]
const L_PERM = mergePerm(
  faceRotCW(36),
  { dst: [0, 3, 6], src: [18, 21, 24] },
  { dst: [45+8, 45+5, 45+2], src: [0, 3, 6] },
  { dst: [27, 30, 33], src: [53, 50, 47] },
  { dst: [18, 21, 24], src: [27, 30, 33] },
);

// F CW: F face rotates CW, U[6,7,8]→R[0,3,6], R[0,3,6]→D[2,1,0], D[2,1,0]→L[8,5,2], L[8,5,2]→U[6,7,8]
const F_PERM = mergePerm(
  faceRotCW(18),
  { dst: [9, 12, 15], src: [6, 7, 8] },
  { dst: [29, 28, 27], src: [9, 12, 15] },
  { dst: [44, 41, 38], src: [29, 28, 27] },
  { dst: [6, 7, 8], src: [44, 41, 38] },
);

// B CW: B face rotates CW, U[2,1,0]→L[0,3,6], L[0,3,6]→D[6,7,8], D[6,7,8]→R[8,5,2], R[8,5,2]→U[2,1,0]
// B face is "seen from behind", so CW from solver's perspective = CCW on the face itself
const B_PERM = mergePerm(
  faceRotCW(45),
  { dst: [36, 39, 42], src: [2, 1, 0] },
  { dst: [33, 34, 35], src: [36, 39, 42] },
  { dst: [11, 14, 17], src: [33, 34, 35] },
  { dst: [2, 1, 0], src: [11, 14, 17] },
);

function invertPerm(perm: MovePerm): MovePerm {
  return { dst: perm.src, src: perm.dst };
}

function doublePerm(perm: MovePerm): MovePerm {
  // Apply once to get intermediate, apply again
  // We need to compose: dst[i] ← src[i] twice
  // After first: result[dst[i]] = old[src[i]]
  // After second: result2[dst[i]] = result[src[i]]
  // We can just return dst→src mapping that represents applying twice
  // But we need the intermediate state concept. Instead, just compose directly.
  // perm applied twice: for each dst position d, its value comes from perm going backwards twice
  // Simpler: build a forward map, apply it twice
  const map = new Map<number, number>();
  for (let i = 0; i < perm.dst.length; i++) {
    map.set(perm.dst[i], perm.src[i]);
  }
  // Compose with itself
  const dst: number[] = [];
  const src: number[] = [];
  for (const [d, s] of map) {
    const s2 = map.get(s);
    if (s2 !== undefined) {
      dst.push(d);
      src.push(s2);
    } else {
      dst.push(d);
      src.push(s);
    }
  }
  return { dst, src };
}

const MOVE_PERMS: Record<string, MovePerm> = {
  'U': U_PERM,
  "U'": invertPerm(U_PERM),
  'U2': doublePerm(U_PERM),
  'D': D_PERM,
  "D'": invertPerm(D_PERM),
  'D2': doublePerm(D_PERM),
  'R': R_PERM,
  "R'": invertPerm(R_PERM),
  'R2': doublePerm(R_PERM),
  'L': L_PERM,
  "L'": invertPerm(L_PERM),
  'L2': doublePerm(L_PERM),
  'F': F_PERM,
  "F'": invertPerm(F_PERM),
  'F2': doublePerm(F_PERM),
  'B': B_PERM,
  "B'": invertPerm(B_PERM),
  'B2': doublePerm(B_PERM),
};

export function applyMove(state: CubeState, move: MoveNotation): CubeState {
  const perm = MOVE_PERMS[move];
  if (!perm) return cloneState(state);
  return applyMovePerm(state, perm);
}

export function applyMoveSequence(state: CubeState, moves: MoveNotation[]): CubeState {
  return moves.reduce((s, m) => applyMove(s, m), state);
}

export const BASE_MOVES: MoveNotation[] = [
  'U', "U'", 'U2', 'D', "D'", 'D2',
  'R', "R'", 'R2', 'L', "L'", 'L2',
  'F', "F'", 'F2', 'B', "B'", 'B2',
];

export { applyMovePerm, MOVE_PERMS };
