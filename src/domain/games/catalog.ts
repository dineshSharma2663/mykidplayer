/** The games in the Play tab. Add a game here and give it a screen in presentation/games. */

export type GameId = 'paint' | 'shapes' | 'abc' | 'numbers' | 'dots' | PuzzleType;

/** Brain puzzles: small logic puzzles with levels 1–3. */
export type PuzzleType = 'ladybug' | 'bunnies' | 'daynight' | 'fruit' | 'clue' | 'ladder' | 'hop';

export type GameGroup = 'draw' | 'trace' | 'path' | 'match' | 'think';

export interface GameInfo {
  id: GameId;
  name: string;
  emoji: string;
  group: GameGroup;
  /** How many stars can be earned (levels, letters, pictures…). */
  totalStars: number;
  /** Video categories this game goes with (for "Now let's play!" links later). */
  related: string[];
}

export const GROUPS: { id: GameGroup; title: string; emoji: string }[] = [
  { id: 'draw', title: 'Draw & Colour', emoji: '🎨' },
  { id: 'trace', title: 'Trace & Write', emoji: '✏️' },
  { id: 'path', title: 'Draw a Path', emoji: '🖍️' },
  { id: 'match', title: 'Match & Sort', emoji: '🧩' },
  { id: 'think', title: 'Brain Puzzles', emoji: '🧠' },
];

export const GAMES: GameInfo[] = [
  { id: 'paint', name: 'Magic Paint', emoji: '🎨', group: 'draw', totalStars: 10, related: ['Craft, Art & Play'] },
  { id: 'shapes', name: 'Shape Tracing', emoji: '⭕', group: 'trace', totalStars: 10, related: ['Colours & Shapes'] },
  { id: 'abc', name: 'ABC Letters', emoji: '🔤', group: 'trace', totalStars: 26, related: ['Alphabet'] },
  { id: 'numbers', name: 'Numbers 0–10', emoji: '🔢', group: 'trace', totalStars: 11, related: ['Counting'] },
  { id: 'dots', name: 'Connect Dots', emoji: '✨', group: 'trace', totalStars: 10, related: ['Counting'] },
  { id: 'hop', name: 'Number Hop', emoji: '🐸', group: 'path', totalStars: 10, related: ['Counting', 'Alphabet'] },
  { id: 'ladybug', name: 'Ladybug Trail', emoji: '🐞', group: 'think', totalStars: 10, related: ['Counting'] },
  { id: 'bunnies', name: 'Bunny Gardens', emoji: '🐰', group: 'think', totalStars: 10, related: ['Animals'] },
  { id: 'daynight', name: 'Day & Night', emoji: '🌞', group: 'think', totalStars: 10, related: ['Colours & Shapes'] },
  { id: 'fruit', name: 'Fruit Squares', emoji: '🍎', group: 'think', totalStars: 10, related: ['Colours & Shapes'] },
  { id: 'clue', name: 'Clue Detective', emoji: '🔍', group: 'think', totalStars: 10, related: ['Animals'] },
  { id: 'ladder', name: 'Growing Ladder', emoji: '🪜', group: 'think', totalStars: 10, related: ['Counting'] },
];

export const gameById = (id: string): GameInfo | undefined => GAMES.find((g) => g.id === id);
