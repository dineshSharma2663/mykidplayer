import type { LadybugPuzzle } from './ladybug';
import { type Level, makeRng, neighbours, type Rng, shuffle } from './rng';

/**
 * 🔢 Number Hop: every box has a number (or letter). Draw one line 1 → 2 → 3 … through
 * all the boxes. The path zigzags: it turns at almost every box, so the line never just
 * runs along the rows. Uses the Ladybug path rules (every box numbered, no fences), so
 * there is exactly one answer.
 *
 * Level 1: 15 boxes (5 × 3). Level 2: 16 boxes (4 × 4). Level 3: 20 boxes (5 × 4).
 */
export const HOP_SIZE: Record<Level, [rows: number, cols: number]> = { 1: [5, 3], 2: [4, 4], 3: [5, 4] };

const isTurn = (a: number, b: number, c: number) => b - a !== c - b;

/** Share of inner boxes where the path turns (1 = turns at every box). */
export function turnRatio(path: readonly number[]): number {
  let turns = 0;
  for (let i = 2; i < path.length; i++) if (isTurn(path[i - 2], path[i - 1], path[i])) turns++;
  return path.length > 2 ? turns / (path.length - 2) : 0;
}

/** Random path through every box that prefers turning. null when the budget runs out. */
function zigzagPath(r: Rng, rows: number, cols: number): number[] | null {
  const n = rows * cols;
  const path = [Math.floor(r() * n)];
  const seen = new Set(path);
  let budget = 4000;
  const free = (x: number) => neighbours(x, rows, cols).filter((y) => !seen.has(y)).length;
  const dfs = (): boolean => {
    if (path.length === n) return true;
    if (--budget < 0) return false;
    const here = path[path.length - 1];
    const prev = path[path.length - 2];
    const options = shuffle(
      r,
      neighbours(here, rows, cols).filter((x) => !seen.has(x)),
    ).sort((a, b) => {
      // Turning first, then (Warnsdorff) boxes with fewer free neighbours, so no box is left stranded.
      const ta = prev === undefined || isTurn(prev, here, a) ? 0 : 1;
      const tb = prev === undefined || isTurn(prev, here, b) ? 0 : 1;
      return ta - tb || free(a) - free(b);
    });
    for (const x of options) {
      path.push(x);
      seen.add(x);
      if (dfs()) return true;
      path.pop();
      seen.delete(x);
    }
    return false;
  };
  return dfs() ? path : null;
}

export function generateNumberHop(level: Level, seed: number): LadybugPuzzle {
  const r = makeRng(seed);
  const [rows, cols] = HOP_SIZE[level];
  let best: number[] | null = null;
  for (let tries = 0; tries < 40; tries++) {
    const p = zigzagPath(r, rows, cols);
    if (p && (!best || turnRatio(p) > turnRatio(best))) best = p;
    if (best && turnRatio(best) >= 0.75) break;
  }
  const path = best ?? Array.from({ length: rows * cols }, (_, i) => (Math.floor(i / cols) % 2 ? Math.floor(i / cols) * cols + cols - 1 - (i % cols) : i));
  const numbers: Record<number, number> = {};
  path.forEach((cell, i) => (numbers[cell] = i + 1));
  return { rows, cols, numbers, walls: [], solution: path };
}

/** Label for number n: "7", or "G" in ABC mode. */
export const hopLabel = (n: number, abc: boolean) => (abc ? String.fromCharCode(64 + n) : String(n));
