import { type Level, makeRng, randInt, shuffle } from './rng';

/**
 * 🍎🍌🍇 Fruit Squares (Latin square / kid sudoku): every row and every column has
 * one of each picture. Values are 0..size-1; null = empty. Exactly one answer.
 */
export interface FruitTheme {
  id: string;
  items: { emoji: string; name: string; plural: string }[];
}

export const FRUIT_THEMES: FruitTheme[] = [
  {
    id: 'fruit',
    items: [
      { emoji: '🍎', name: 'apple', plural: 'apples' },
      { emoji: '🍌', name: 'banana', plural: 'bananas' },
      { emoji: '🍇', name: 'grape', plural: 'grapes' },
      { emoji: '🍓', name: 'strawberry', plural: 'strawberries' },
    ],
  },
  {
    id: 'animals',
    items: [
      { emoji: '🐶', name: 'dog', plural: 'dogs' },
      { emoji: '🐱', name: 'cat', plural: 'cats' },
      { emoji: '🐰', name: 'bunny', plural: 'bunnies' },
      { emoji: '🐸', name: 'frog', plural: 'frogs' },
    ],
  },
  {
    id: 'colours',
    items: [
      { emoji: '🔴', name: 'red ball', plural: 'red balls' },
      { emoji: '🔵', name: 'blue ball', plural: 'blue balls' },
      { emoji: '🟡', name: 'yellow ball', plural: 'yellow balls' },
      { emoji: '🟢', name: 'green ball', plural: 'green balls' },
    ],
  },
];

export interface FruitPuzzle {
  size: number;
  theme: FruitTheme;
  givens: (number | null)[];
  solution: number[];
}

export type FruitProblem = { cells: number[]; value: number };

/** Counts answers (stops at `cap`). */
export function countFruitSolutions(p: Pick<FruitPuzzle, 'size' | 'givens'>, cap = 2): number {
  const n = p.size;
  const g = [...p.givens];
  let count = 0;
  const fits = (i: number, v: number) => {
    const r = Math.floor(i / n);
    const c = i % n;
    for (let k = 0; k < n; k++) if (g[r * n + k] === v || g[k * n + c] === v) return false;
    return true;
  };
  const dfs = (i: number) => {
    if (count >= cap) return;
    if (i === n * n) {
      count++;
      return;
    }
    if (g[i] !== null) return dfs(i + 1);
    for (let v = 0; v < n; v++) {
      if (!fits(i, v)) continue;
      g[i] = v;
      dfs(i + 1);
      g[i] = null;
    }
  };
  dfs(0);
  return count;
}

export function generateFruit(level: Level, seed: number): FruitPuzzle {
  const r = makeRng(seed);
  const big = level === 3 && r() < 0.5;
  const size = level === 1 ? 2 : big ? 4 : 3;
  const empties = level === 1 ? 1 + randInt(r, 2) : level === 2 ? 2 + randInt(r, 2) : big ? 3 + randInt(r, 2) : 4 + randInt(r, 2);
  const theme = FRUIT_THEMES[level === 1 ? 0 : randInt(r, FRUIT_THEMES.length)];

  // Shuffle the rows, columns and pictures of a simple base square.
  const rows = shuffle(r, [...Array(size).keys()]);
  const cols = shuffle(r, [...Array(size).keys()]);
  const syms = shuffle(r, [...Array(size).keys()]);
  const solution = [...Array(size * size).keys()].map((i) => syms[(rows[Math.floor(i / size)] + cols[i % size]) % size]);

  const givens: (number | null)[] = [...solution];
  let emptied = 0;
  for (const i of shuffle(r, [...solution.keys()])) {
    if (emptied >= empties) break;
    const keep = givens[i];
    givens[i] = null;
    if (countFruitSolutions({ size, givens }) === 1) emptied++;
    else givens[i] = keep;
  }
  return { size, theme, givens, solution };
}

/** Same picture twice in a row or column. */
export function fruitProblems(p: FruitPuzzle, grid: readonly (number | null)[]): FruitProblem[] {
  const n = p.size;
  const out: FruitProblem[] = [];
  const lines: number[][] = [];
  for (let k = 0; k < n; k++) {
    lines.push([...Array(n).keys()].map((c) => k * n + c));
    lines.push([...Array(n).keys()].map((r) => r * n + k));
  }
  for (const line of lines)
    for (let v = 0; v < n; v++) {
      const cells = line.filter((i) => grid[i] === v);
      if (cells.length > 1) out.push({ cells, value: v });
    }
  return out;
}

export function isFruitSolved(p: FruitPuzzle, grid: readonly (number | null)[]): boolean {
  return grid.every((v) => v !== null) && fruitProblems(p, grid).length === 0;
}

/** Hint: a wrong picture to change, else an empty cell and what goes there. */
export function fruitHint(p: FruitPuzzle, grid: readonly (number | null)[]): { cell: number; value: number } | null {
  const wrong = grid.findIndex((v, i) => v !== null && p.givens[i] === null && v !== p.solution[i]);
  if (wrong >= 0) return { cell: wrong, value: p.solution[wrong] };
  const empty = grid.findIndex((v) => v === null);
  return empty >= 0 ? { cell: empty, value: p.solution[empty] } : null;
}
