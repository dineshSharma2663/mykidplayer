import { type Level, makeRng, randInt, shuffle } from './rng';

/**
 * 🌞🌙 Day & Night (two-symbol balance). 0 = sun, 1 = moon, null = empty.
 * Levels 1–2: sun and moon take turns in each row (no two the same side by side).
 * Level 3 (4×4): every row and every column has 2 suns and 2 moons, and never three
 * the same in a line. Every puzzle has exactly one answer.
 */
export type Sky = 0 | 1;
export type SkyCell = Sky | null;

export interface DayNightPuzzle {
  rows: number;
  cols: number;
  rule: 'alternate' | 'balance';
  /** locked cells (null = the child fills it) */
  givens: SkyCell[];
  solution: Sky[];
}

export type SkyProblem = { reason: 'touching' | 'three' | 'tooMany'; cells: number[] };

/** All full grids that follow the rule (small: 2^rows, or 90 for the 4×4 balance grid). */
function allGrids(rows: number, cols: number, rule: DayNightPuzzle['rule']): Sky[][] {
  if (rule === 'alternate') {
    const out: Sky[][] = [];
    for (let mask = 0; mask < 1 << rows; mask++)
      out.push([...Array(rows * cols).keys()].map((i) => ((((mask >> Math.floor(i / cols)) & 1) + (i % cols)) % 2) as Sky));
    return out;
  }
  const rowsOk = [...Array(1 << cols).keys()].filter((m) => bits(m, cols).filter((b) => b === 1).length === cols / 2);
  const out: Sky[][] = [];
  const pickRows = (acc: number[]) => {
    if (acc.length === rows) {
      const g = acc.flatMap((m) => bits(m, cols));
      if (gridProblems({ rows, cols, rule, givens: [], solution: [] }, g).length === 0) out.push(g);
      return;
    }
    for (const m of rowsOk) pickRows([...acc, m]);
  };
  pickRows([]);
  return out;
}

const bits = (m: number, n: number): Sky[] => [...Array(n).keys()].map((i) => ((m >> i) & 1) as Sky);

export function solveDayNight(p: DayNightPuzzle): Sky[][] {
  return allGrids(p.rows, p.cols, p.rule).filter((g) => g.every((v, i) => p.givens[i] === null || p.givens[i] === v));
}

export function generateDayNight(level: Level, seed: number): DayNightPuzzle {
  const r = makeRng(seed);
  const [rows, cols, rule, empties] = level === 1 ? [1, 4, 'alternate', 1 + randInt(r, 2)] : level === 2 ? [2, 4, 'alternate', 4 + randInt(r, 2)] : [4, 4, 'balance', 7];
  const grids = allGrids(rows, cols, rule as DayNightPuzzle['rule']);
  const solution = grids[randInt(r, grids.length)];
  const p: DayNightPuzzle = { rows, cols, rule: rule as DayNightPuzzle['rule'], givens: [...solution], solution };
  // Empty cells one by one, keeping exactly one answer.
  let emptied = 0;
  for (const i of shuffle(r, [...solution.keys()])) {
    if (emptied >= empties) break;
    const keep = p.givens[i];
    p.givens[i] = null;
    if (solveDayNight(p).length === 1) emptied++;
    else p.givens[i] = keep;
  }
  return p;
}

/** Rule problems on the board (for wiggles and the spoken reminder). */
export function gridProblems(p: DayNightPuzzle, grid: readonly SkyCell[]): SkyProblem[] {
  const out: SkyProblem[] = [];
  const lines: number[][] = [];
  for (let r = 0; r < p.rows; r++) lines.push([...Array(p.cols).keys()].map((c) => r * p.cols + c));
  if (p.rule === 'balance') for (let c = 0; c < p.cols; c++) lines.push([...Array(p.rows).keys()].map((r) => r * p.cols + c));

  for (const line of lines) {
    if (p.rule === 'alternate') {
      for (let k = 1; k < line.length; k++) {
        const a = grid[line[k - 1]];
        if (a !== null && a === grid[line[k]]) out.push({ reason: 'touching', cells: [line[k - 1], line[k]] });
      }
      continue;
    }
    for (let k = 2; k < line.length; k++) {
      const a = grid[line[k]];
      if (a !== null && a === grid[line[k - 1]] && a === grid[line[k - 2]]) out.push({ reason: 'three', cells: line.slice(k - 2, k + 1) });
    }
    for (const sym of [0, 1] as Sky[]) {
      const cells = line.filter((i) => grid[i] === sym);
      if (cells.length > line.length / 2) out.push({ reason: 'tooMany', cells });
    }
  }
  return out;
}

export function isDayNightSolved(p: DayNightPuzzle, grid: readonly SkyCell[]): boolean {
  return grid.every((v) => v !== null) && gridProblems(p, grid).length === 0;
}

/** Hint: a wrong cell to change, else an empty cell and what goes there. */
export function dayNightHint(p: DayNightPuzzle, grid: readonly SkyCell[]): { cell: number; value: Sky } | null {
  const wrong = grid.findIndex((v, i) => v !== null && p.givens[i] === null && v !== p.solution[i]);
  if (wrong >= 0) return { cell: wrong, value: p.solution[wrong] };
  const empty = grid.findIndex((v) => v === null);
  return empty >= 0 ? { cell: empty, value: p.solution[empty] } : null;
}
