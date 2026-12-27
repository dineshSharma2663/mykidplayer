import { type Level, makeRng, neighbours, randInt, type Rng, shuffle } from './rng';

/**
 * 🐰 Bunny Gardens (region placement): one bunny in every coloured garden.
 * Level 2 adds "one bunny in each row"; level 3 adds "one in each column" and
 * "bunnies can't touch" (not even corners). Levels 1 and 2 accept any answer that
 * follows the rules (level 2 picks gardens with as few answers as possible); level 3
 * always has exactly one answer.
 */
export interface BunnyPuzzle {
  size: number;
  /** garden id for each cell */
  regions: number[];
  rules: { row: boolean; col: boolean; noTouch: boolean };
  /** one valid answer (cells with a bunny) */
  solution: number[];
}

export type BunnyProblem = { reason: 'garden' | 'row' | 'col' | 'touch'; cells: number[] };

const rowOf = (p: BunnyPuzzle, i: number) => Math.floor(i / p.size);
const colOf = (p: BunnyPuzzle, i: number) => i % p.size;
const touching = (p: BunnyPuzzle, a: number, b: number) => a !== b && Math.abs(rowOf(p, a) - rowOf(p, b)) <= 1 && Math.abs(colOf(p, a) - colOf(p, b)) <= 1;

/** Grows gardens outward from the seed cells, one random cell at a time. */
function growRegions(r: Rng, size: number, seeds: number[]): number[] {
  const regions = new Array<number>(size * size).fill(-1);
  seeds.forEach((s, g) => (regions[s] = g));
  let left = size * size - seeds.length;
  while (left > 0) {
    const g = randInt(r, seeds.length);
    const frontier = regions.flatMap((owner, i) => (owner === g ? neighbours(i, size, size).filter((x) => regions[x] === -1) : []));
    if (!frontier.length) continue;
    regions[frontier[randInt(r, frontier.length)]] = g;
    left--;
  }
  return regions;
}

/** Every answer that follows the rules (stops at `cap`). */
export function solveBunnies(p: BunnyPuzzle, cap = 500): number[][] {
  const gardens = [...new Set(p.regions)].sort((a, b) => a - b);
  const cellsOf = gardens.map((g) => p.regions.flatMap((owner, i) => (owner === g ? [i] : [])));
  const out: number[][] = [];
  const chosen: number[] = [];
  const ok = (c: number) =>
    chosen.every((x) => !(p.rules.row && rowOf(p, x) === rowOf(p, c)) && !(p.rules.col && colOf(p, x) === colOf(p, c)) && !(p.rules.noTouch && touching(p, x, c)));
  const dfs = (g: number) => {
    if (out.length >= cap) return;
    if (g === gardens.length) {
      out.push([...chosen]);
      return;
    }
    for (const c of cellsOf[g]) {
      if (!ok(c)) continue;
      chosen.push(c);
      dfs(g + 1);
      chosen.pop();
    }
  };
  dfs(0);
  return out;
}

export function generateBunnies(level: Level, seed: number): BunnyPuzzle {
  const r = makeRng(seed);
  let best: BunnyPuzzle | null = null;
  let bestCount = Infinity;
  for (let attempt = 0; ; attempt++) {
    let size: number;
    let solution: number[];
    let rules: BunnyPuzzle['rules'];
    if (level === 1) {
      size = 3;
      rules = { row: false, col: false, noTouch: false };
      solution = shuffle(r, [...Array(9).keys()]).slice(0, 3);
    } else if (level === 2) {
      size = r() < 0.5 ? 3 : 4;
      rules = { row: true, col: false, noTouch: false };
      solution = [...Array(size).keys()].map((row) => row * size + randInt(r, size));
    } else {
      size = 4;
      rules = { row: true, col: true, noTouch: true };
      const cols = r() < 0.5 ? [1, 3, 0, 2] : [2, 0, 3, 1]; // the only two ways on 4×4
      solution = cols.map((c, row) => row * size + c);
    }
    const p: BunnyPuzzle = { size, regions: growRegions(r, size, solution), rules, solution };
    if (level === 1) return p;
    const count = solveBunnies(p, 50).length;
    if (count < bestCount) [best, bestCount] = [p, count];
    // Level 3 must be unique; level 2 keeps the fewest-answers try out of 60.
    if (count === 1 || (level === 2 && attempt >= 60) || attempt > 400) return best ?? p;
  }
}

/** Rule problems in the current board, so the screen can wiggle those bunnies. */
export function bunnyProblems(p: BunnyPuzzle, bunnies: readonly number[]): BunnyProblem[] {
  const out: BunnyProblem[] = [];
  const group = (reason: BunnyProblem['reason'], key: (i: number) => number) => {
    const by = new Map<number, number[]>();
    for (const b of bunnies) by.set(key(b), [...(by.get(key(b)) ?? []), b]);
    for (const cells of by.values()) if (cells.length > 1) out.push({ reason, cells });
  };
  group('garden', (i) => p.regions[i]);
  if (p.rules.row) group('row', (i) => rowOf(p, i));
  if (p.rules.col) group('col', (i) => colOf(p, i));
  if (p.rules.noTouch)
    for (let a = 0; a < bunnies.length; a++)
      for (let b = a + 1; b < bunnies.length; b++) if (touching(p, bunnies[a], bunnies[b])) out.push({ reason: 'touch', cells: [bunnies[a], bunnies[b]] });
  return out;
}

export function isBunniesSolved(p: BunnyPuzzle, bunnies: readonly number[]): boolean {
  return bunnies.length === new Set(p.regions).size && bunnyProblems(p, bunnies).length === 0;
}

/** Hint: the answer closest to the board now, then one bunny to add or one to move away. */
export function bunnyHint(p: BunnyPuzzle, bunnies: readonly number[]): { add: number } | { remove: number } | null {
  const all = solveBunnies(p);
  if (!all.length) return null;
  const score = (s: number[]) => bunnies.filter((b) => s.includes(b)).length * 2 - bunnies.length;
  const best = all.reduce((a, b) => (score(b) > score(a) ? b : a));
  const wrong = bunnies.find((b) => !best.includes(b));
  if (wrong !== undefined) return { remove: wrong };
  const missing = best.find((c) => !bunnies.includes(c));
  return missing === undefined ? null : { add: missing };
}
