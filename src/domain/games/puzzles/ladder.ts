import { type Level, makeRng, pick, shuffle } from './rng';

/**
 * 🪜 Growing Ladder (ordering): put the picture cards on the ladder in order from the
 * bottom step to the top. Level 1: 3 steps with the bottom card already placed.
 * Level 2: 4 steps. Level 3: 5 steps, including "one thing changes each step" sets.
 */
export interface LadderItem {
  /** Emoji (or a letter/number) shown on the card. */
  face: string;
  name: string;
  /** Size of the face, for sets where only the size changes. */
  scale?: number;
}

export interface LadderSet {
  id: string;
  /** Spoken after the rule, e.g. "How does a seed grow into a tree?" */
  say: string;
  items: LadderItem[];
  levels: Level[];
}

const I = (face: string, name: string, scale?: number): LadderItem => ({ face, name, scale });

export const LADDER_SETS: LadderSet[] = [
  { id: 'grow', say: 'How does a seed grow into a tree?', levels: [1, 2], items: [I('🌰', 'seed'), I('🌱', 'sprout'), I('🌿', 'plant'), I('🌳', 'tree')] },
  { id: 'chick', say: 'How does an egg become a hen?', levels: [1, 2], items: [I('🥚', 'egg'), I('🐣', 'hatching chick'), I('🐥', 'chick'), I('🐔', 'hen')] },
  { id: 'butterfly', say: 'How does an egg become a butterfly?', levels: [1], items: [I('🥚', 'egg'), I('🐛', 'caterpillar'), I('🦋', 'butterfly')] },
  {
    id: 'size',
    say: 'From the smallest animal to the biggest!',
    levels: [1, 2, 3],
    items: [I('🐭', 'mouse'), I('🐱', 'cat'), I('🐶', 'dog'), I('🐴', 'horse'), I('🐘', 'elephant')],
  },
  { id: 'apples', say: 'From one apple to the most apples!', levels: [1], items: [I('🍎', 'one apple'), I('🍎🍎', 'two apples'), I('🍎🍎🍎', 'three apples')] },
  { id: 'numbers', say: 'Count up: from one to five!', levels: [2, 3], items: [I('1', 'one'), I('2', 'two'), I('3', 'three'), I('4', 'four'), I('5', 'five')] },
  { id: 'day', say: 'From morning to night!', levels: [1, 2], items: [I('🌅', 'morning'), I('☀️', 'afternoon'), I('🌇', 'evening'), I('🌙', 'night')] },
  {
    id: 'ready',
    say: 'What do you do first in the morning?',
    levels: [1, 2],
    items: [I('🛏️', 'wake up'), I('🪥', 'brush your teeth'), I('👕', 'get dressed'), I('🎒', 'go to school')],
  },
  { id: 'life', say: 'From a baby to a grandparent!', levels: [1, 2], items: [I('👶', 'baby'), I('🧒', 'child'), I('🧑', 'grown-up'), I('🧓', 'grandparent')] },
  { id: 'letters', say: 'Put the letters in A B C order!', levels: [3], items: [I('A', 'A'), I('B', 'B'), I('C', 'C'), I('D', 'D'), I('E', 'E')] },
  {
    id: 'moon',
    say: 'The moon grows a little bit each night!',
    levels: [3],
    items: [I('🌑', 'dark moon'), I('🌒', 'thin moon'), I('🌓', 'half moon'), I('🌔', 'big moon'), I('🌕', 'full moon')],
  },
  {
    id: 'balloon',
    say: 'From the smallest balloon to the biggest!',
    levels: [1, 2, 3],
    items: [
      I('🎈', 'tiny balloon', 0.45),
      I('🎈', 'small balloon', 0.6),
      I('🎈', 'middle balloon', 0.75),
      I('🎈', 'big balloon', 0.9),
      I('🎈', 'giant balloon', 1.05),
    ],
  },
];

export interface LadderPuzzle {
  set: LadderSet;
  /** Items in the right order, bottom step first. */
  items: LadderItem[];
  /** Item indexes already on the ladder at the start (level 1: the bottom one). */
  preplaced: number[];
  /** Item indexes in the tray, shuffled. */
  tray: number[];
}

export const STEPS: Record<Level, number> = { 1: 3, 2: 4, 3: 5 };

export function generateLadder(level: Level, seed: number): LadderPuzzle {
  const r = makeRng(seed);
  const n = STEPS[level];
  const set = pick(
    r,
    LADDER_SETS.filter((s) => s.levels.includes(level) && s.items.length >= n),
  );
  // Longer sets: keep the first and last and spread the rest evenly.
  const items = Array.from({ length: n }, (_, k) => set.items[Math.round((k * (set.items.length - 1)) / (n - 1))]);
  const preplaced = level === 1 ? [0] : [];
  let tray = shuffle(
    r,
    items.map((_, i) => i).filter((i) => !preplaced.includes(i)),
  );
  // Never hand over the tray already in order.
  if (tray.every((v, i) => i === 0 || tray[i - 1] < v)) tray = [...tray.slice(1), tray[0]];
  return { set, items, preplaced, tray };
}

/** Where a card belongs, as a spoken nudge when it's put on the wrong step. */
export function wrongStepHint(itemIndex: number, step: number): string {
  return itemIndex > step ? 'Hmm, that one goes higher up the ladder!' : 'Hmm, that one goes lower down the ladder!';
}
