import { type Level, makeRng, neighbours, randInt, type Rng, shuffle } from './rng';

/**
 * 🐞 Ladybug Trail (path puzzle): walk from 1 to the last number, in order, through
 * every leaf, moving up/down/left/right, never stepping on a leaf twice, never
 * crossing a fence. Any path that follows the rules wins (several may exist).
 */
export interface LadybugPuzzle {
  rows: number;
  cols: number;
  /** cell index → number shown on it (1 is the start, the highest is the end) */
  numbers: Record<number, number>;
  /** fences between two neighbouring cells, as "a-b" with a < b */
  walls: string[];
  /** one valid path, used as a fallback for hints */
  solution: number[];
}

export type StepResult = 'ok' | 'visited' | 'far' | 'wall' | 'wrongNumber' | 'lonely';

const wallKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function hamiltonianPath(r: Rng, rows: number, cols: number): number[] {
  const n = rows * cols;
  for (;;) {
    const start = randInt(r, n);
    const path = [start];
    const seen = new Set(path);
    const dfs = (): boolean => {
      if (path.length === n) return true;
      const here = path[path.length - 1];
      // Warnsdorff: try the neighbour with the fewest free neighbours first (random ties).
      const next = shuffle(r, neighbours(here, rows, cols).filter((x) => !seen.has(x))).sort(
        (a, b) => neighbours(a, rows, cols).filter((x) => !seen.has(x)).length - neighbours(b, rows, cols).filter((x) => !seen.has(x)).length,
      );
      for (const x of next) {
        path.push(x);
        seen.add(x);
        if (dfs()) return true;
        path.pop();
        seen.delete(x);
      }
      return false;
    };
    if (dfs()) return path;
  }
}

export function generateLadybug(level: Level, seed: number): LadybugPuzzle {
  const r = makeRng(seed);
  const [rows, cols] = level === 1 ? [3, 3] : level === 2 ? (r() < 0.5 ? [3, 3] : [3, 4]) : [4, 4];
  const path = hamiltonianPath(r, rows, cols);
  const k = level === 1 ? 2 : level === 2 ? 3 : 4;
  const n = path.length;

  // Numbers at the start, the end, and spread out in between (a little random).
  const idx = [0];
  for (let j = 1; j < k - 1; j++) {
    const even = Math.round((j * (n - 1)) / (k - 1));
    idx.push(Math.min(n - 2 - (k - 2 - j), Math.max(idx[j - 1] + 2, even + randInt(r, 3) - 1)));
  }
  idx.push(n - 1);
  const numbers: Record<number, number> = {};
  idx.forEach((p, j) => (numbers[path[p]] = j + 1));

  // Level 3: one or two fences the solution never crosses.
  const walls: string[] = [];
  if (level === 3) {
    const onPath = new Set(path.slice(1).map((x, i) => wallKey(path[i], x)));
    const options: string[] = [];
    for (let i = 0; i < n; i++) for (const j of neighbours(i, rows, cols)) if (i < j && !onPath.has(wallKey(i, j))) options.push(wallKey(i, j));
    walls.push(...shuffle(r, options).slice(0, 1 + randInt(r, 2)));
  }
  return { rows, cols, numbers, walls, solution: path };
}

export const lastNumber = (p: LadybugPuzzle) => Math.max(...Object.values(p.numbers));
export const startCell = (p: LadybugPuzzle) => Number(Object.keys(p.numbers).find((k) => p.numbers[Number(k)] === 1));

export function canMove(p: LadybugPuzzle, a: number, b: number): boolean {
  return neighbours(a, p.rows, p.cols).includes(b) && !p.walls.includes(wallKey(a, b));
}

/** Number the ladybug must reach next, given the trail so far. */
export function nextNumber(p: LadybugPuzzle, trail: readonly number[]): number {
  return trail.filter((c) => p.numbers[c] !== undefined).length + 1;
}

/** Can the ladybug step from the end of the trail onto cell `to`? */
export function checkStep(p: LadybugPuzzle, trail: readonly number[], to: number): StepResult {
  const here = trail[trail.length - 1];
  if (trail.includes(to)) return 'visited';
  if (!neighbours(here, p.rows, p.cols).includes(to)) return 'far';
  if (!canMove(p, here, to)) return 'wall';
  const num = p.numbers[to];
  if (num !== undefined && num !== nextNumber(p, trail)) return 'wrongNumber';
  if (num === lastNumber(p) && trail.length + 1 < p.rows * p.cols) return 'lonely';
  return 'ok';
}

export function isLadybugSolved(p: LadybugPuzzle, trail: readonly number[]): boolean {
  return trail.length === p.rows * p.cols && p.numbers[trail[trail.length - 1]] === lastNumber(p);
}

/** Finishes the trail if possible (depth-first search); null when it is a dead end. */
export function completeTrail(p: LadybugPuzzle, trail: readonly number[], limit = 200000): number[] | null {
  const path = [...trail];
  const seen = new Set(path);
  let budget = limit;
  const dfs = (): boolean => {
    if (--budget < 0) return false;
    if (isLadybugSolved(p, path)) return true;
    for (const x of neighbours(path[path.length - 1], p.rows, p.cols)) {
      if (seen.has(x) || checkStep(p, path, x) !== 'ok') continue;
      path.push(x);
      seen.add(x);
      if (dfs()) return true;
      path.pop();
      seen.delete(x);
    }
    return false;
  };
  return path.length && dfs() ? path : null;
}

/** Counts complete solutions (up to `cap`), for the checker script. */
export function countLadybugSolutions(p: LadybugPuzzle, cap = 1000): number {
  let count = 0;
  const path = [startCell(p)];
  const seen = new Set(path);
  const dfs = () => {
    if (count >= cap) return;
    if (isLadybugSolved(p, path)) {
      count++;
      return;
    }
    for (const x of neighbours(path[path.length - 1], p.rows, p.cols)) {
      if (seen.has(x) || checkStep(p, path, x) !== 'ok') continue;
      path.push(x);
      seen.add(x);
      dfs();
      path.pop();
      seen.delete(x);
    }
  };
  dfs();
  return count;
}

/**
 * Hint: the next cell to step on, or how many steps to keep (undo the rest) when the
 * trail so far can't be finished.
 */
export function ladybugHint(p: LadybugPuzzle, trail: readonly number[]): { next: number } | { keep: number } {
  if (!trail.length) return { next: startCell(p) };
  const done = completeTrail(p, trail);
  if (done) return { next: done[trail.length] };
  for (let keep = trail.length - 1; keep >= 1; keep--) if (completeTrail(p, trail.slice(0, keep))) return { keep };
  return { keep: 1 };
}
