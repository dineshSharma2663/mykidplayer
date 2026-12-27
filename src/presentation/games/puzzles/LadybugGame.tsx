import { generateLadybug, lastNumber, type LadybugPuzzle } from '@/domain/games/puzzles/ladybug';
import { listWords } from '@/domain/games/puzzles/rng';
import { PathGame, type PathSkin } from './PathGame';
import type { PuzzleScreenProps } from './PuzzleFrame';

function ruleFor(p: LadybugPuzzle): string {
  const nums = Array.from({ length: lastNumber(p) }, (_, i) => String(i + 1));
  return `Help the ladybug walk to ${listWords(nums.map((n, i) => (i === 0 ? n : `then ${n}`))).replace(' and then', ', then')}, and visit every leaf!${p.walls.length ? " Ladybugs can't climb the fences." : ''}`;
}

const SKIN: PathSkin = {
  type: 'ladybug',
  winEmoji: '🐞',
  mover: '🐞',
  generate: generateLadybug,
  rule: ruleFor,
  label: String,
  say: {
    visited: 'Oops, the ladybug already walked there.',
    wall: "There's a fence! The ladybug has to go around.",
    lonely: 'Some leaves are still lonely! Visit every leaf first.',
    start: 'Start from the ladybug!',
    hint: (next) => `Let's look carefully. Go to number ${next} next, and visit every leaf on the way.`,
    glow: 'Try the glowing leaf!',
  },
  tile: ({ visited, solved }) => ({
    bg: solved ? '#FFD6E7' : visited ? '#C9F2C2' : '#E8F8E0',
    border: '#9ED89A',
    content: solved ? '🌸' : '🍃',
    faded: visited && !solved,
  }),
  badges: true,
  line: { color: '#E8553B', dotted: true },
};

/** 🐞 Ladybug Trail: one path through the numbers that visits every leaf. */
export function LadybugGame({ daily }: PuzzleScreenProps = {}) {
  return <PathGame skin={SKIN} daily={daily} />;
}
