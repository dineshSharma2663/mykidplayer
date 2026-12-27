import { arc, type GuideStroke, join, line, poly, type Pt } from '../trace';

/** One thing to trace: its strokes (in order) and what happens when it is finished. */
export interface TraceItem {
  key: string;
  /** Big tile face in the picker. */
  face: string;
  /** Spoken name, e.g. "circle", "A", "three". */
  name: string;
  strokes: GuideStroke[];
  /** Spoken when starting. */
  prompt: string;
  /** Emoji that pops up when finished, and what is said. */
  reward: { emoji: string; say: string };
}

// Letter box: top, bottom, middle.
const T = 0.12;
const B = 0.88;
const M = 0.5;

// ---------- Shapes (game 3) ----------

function starStroke(): Pt[] {
  const pts = Array.from({ length: 5 }, (_, i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return [0.5 + 0.4 * Math.cos(a), 0.54 + 0.4 * Math.sin(a)] as const;
  });
  // Pentagram order: 0 → 2 → 4 → 1 → 3 → 0
  return [pts[0], pts[2], pts[4], pts[1], pts[3], pts[0]];
}

export const SHAPES: TraceItem[] = [
  { key: 'line-across', face: '➖', name: 'line', strokes: [line([0.12, 0.5], [0.88, 0.5])], prompt: "Let's trace a line! Start at the green dot and go across.", reward: { emoji: '🐛', say: 'A line! Wiggle wiggle, a caterpillar!' } },
  { key: 'line-down', face: '⬇️', name: 'line down', strokes: [line([0.5, 0.12], [0.5, 0.88])], prompt: "Now a line going down! Start at the green dot.", reward: { emoji: '🌧️', say: 'Down, down, like rain!' } },
  { key: 'zigzag', face: '⚡', name: 'zig-zag', strokes: [poly([0.1, 0.65], [0.26, 0.35], [0.42, 0.65], [0.58, 0.35], [0.74, 0.65], [0.9, 0.35])], prompt: "Let's trace a zig-zag! Up and down, up and down.", reward: { emoji: '⚡', say: 'Zig-zag! Like lightning!' } },
  {
    key: 'wave',
    face: '🌊',
    name: 'wave',
    strokes: [join(arc(0.22, 0.5, 0.12, 0.14, 180, 360), arc(0.46, 0.5, 0.12, 0.14, 180, 0), arc(0.7, 0.5, 0.12, 0.14, 180, 360))],
    prompt: "Let's trace a wave! Like the sea.",
    reward: { emoji: '🌊', say: 'A wave! Splash!' },
  },
  { key: 'circle', face: '⭕', name: 'circle', strokes: [arc(0.5, 0.5, 0.36, 0.36, -90, 270)], prompt: "Let's trace a circle! Start at the green dot.", reward: { emoji: '🍪', say: 'A circle! It is a yummy cookie!' } },
  { key: 'square', face: '🟥', name: 'square', strokes: [poly([0.18, 0.18], [0.82, 0.18], [0.82, 0.82], [0.18, 0.82], [0.18, 0.18])], prompt: "Let's trace a square! Four sides, all the same.", reward: { emoji: '🎁', say: 'A square! It is a present!' } },
  { key: 'triangle', face: '🔺', name: 'triangle', strokes: [poly([0.5, 0.14], [0.86, 0.82], [0.14, 0.82], [0.5, 0.14])], prompt: "Let's trace a triangle! Three sides.", reward: { emoji: '🍕', say: 'A triangle! It is a pizza slice!' } },
  { key: 'rectangle', face: '▭', name: 'rectangle', strokes: [poly([0.1, 0.28], [0.9, 0.28], [0.9, 0.72], [0.1, 0.72], [0.1, 0.28])], prompt: "Let's trace a rectangle! Two long sides and two short sides.", reward: { emoji: '🚪', say: 'A rectangle! Like a door!' } },
  { key: 'star', face: '⭐', name: 'star', strokes: [starStroke()], prompt: "Let's trace a star! Follow the arrows.", reward: { emoji: '🌟', say: 'A star! Twinkle twinkle!' } },
  {
    key: 'heart',
    face: '❤️',
    name: 'heart',
    strokes: [join(arc(0.34, 0.34, 0.16, 0.15, 0, -180), line([0.18, 0.34], [0.5, 0.86]), line([0.5, 0.86], [0.82, 0.34]), arc(0.66, 0.34, 0.16, 0.15, 0, -180))],
    prompt: "Let's trace a heart! Start at the top in the middle.",
    reward: { emoji: '💖', say: 'A heart! Lots of love!' },
  },
];

// ---------- Letters A–Z (game 4) ----------

const L: Record<string, GuideStroke[]> = {
  A: [line([M, T], [0.22, B]), line([M, T], [0.78, B]), line([0.34, 0.62], [0.66, 0.62])],
  B: [line([0.3, T], [0.3, B]), join([[0.3, T]], arc(0.52, 0.31, 0.2, 0.19, -90, 90), [[0.3, 0.5]]), join([[0.3, 0.5]], arc(0.55, 0.69, 0.22, 0.19, -90, 90), [[0.3, B]])],
  C: [arc(0.52, M, 0.3, 0.38, -45, -315)],
  D: [line([0.3, T], [0.3, B]), join([[0.3, T]], arc(0.42, M, 0.34, 0.38, -90, 90), [[0.3, B]])],
  E: [line([0.3, T], [0.3, B]), line([0.3, T], [0.74, T]), line([0.3, M], [0.66, M]), line([0.3, B], [0.74, B])],
  F: [line([0.3, T], [0.3, B]), line([0.3, T], [0.74, T]), line([0.3, M], [0.66, M])],
  G: [arc(0.52, M, 0.3, 0.38, -45, -360), line([0.82, M], [0.58, M])],
  H: [line([0.26, T], [0.26, B]), line([0.74, T], [0.74, B]), line([0.26, M], [0.74, M])],
  I: [line([M, T], [M, B]), line([0.32, T], [0.68, T]), line([0.32, B], [0.68, B])],
  J: [join([[0.64, T]], arc(0.44, 0.66, 0.2, 0.22, 0, 180)), line([0.4, T], [0.84, T])],
  K: [line([0.3, T], [0.3, B]), line([0.74, T], [0.3, 0.56]), line([0.42, 0.45], [0.76, B])],
  L: [line([0.3, T], [0.3, B]), line([0.3, B], [0.74, B])],
  M: [line([0.2, B], [0.2, T]), poly([0.2, T], [M, 0.62], [0.8, T]), line([0.8, T], [0.8, B])],
  N: [line([0.24, B], [0.24, T]), line([0.24, T], [0.76, B]), line([0.76, B], [0.76, T])],
  O: [arc(M, M, 0.3, 0.38, -90, -450)],
  P: [line([0.3, T], [0.3, B]), join([[0.3, T]], arc(0.5, 0.31, 0.22, 0.19, -90, 90), [[0.3, M]])],
  Q: [arc(M, M, 0.3, 0.38, -90, -450), line([0.58, 0.66], [0.84, 0.92])],
  R: [line([0.3, T], [0.3, B]), join([[0.3, T]], arc(0.5, 0.31, 0.22, 0.19, -90, 90), [[0.3, M]]), line([0.48, M], [0.76, B])],
  S: [join(arc(M, 0.31, 0.24, 0.19, -20, -270), arc(M, 0.69, 0.25, 0.19, -90, 160))],
  T: [line([0.2, T], [0.8, T]), line([M, T], [M, B])],
  U: [join([[0.26, T]], arc(M, 0.6, 0.24, 0.28, 180, 0), [[0.74, T]])],
  V: [poly([0.2, T], [M, B], [0.8, T])],
  W: [poly([0.12, T], [0.31, B], [M, 0.4], [0.69, B], [0.88, T])],
  X: [line([0.24, T], [0.76, B]), line([0.76, T], [0.24, B])],
  Y: [line([0.24, T], [M, M]), line([0.76, T], [M, M]), line([M, M], [M, B])],
  Z: [poly([0.24, T], [0.76, T], [0.24, B], [0.76, B])],
};

const WORDS: Record<string, [string, string]> = {
  A: ['🍎', 'Apple'], B: ['⚽', 'Ball'], C: ['🐱', 'Cat'], D: ['🐶', 'Dog'], E: ['🐘', 'Elephant'], F: ['🐟', 'Fish'], G: ['🍇', 'Grapes'],
  H: ['🏠', 'House'], I: ['🍦', 'Ice cream'], J: ['🧃', 'Juice'], K: ['🪁', 'Kite'], L: ['🦁', 'Lion'], M: ['🌙', 'Moon'], N: ['🪺', 'Nest'],
  O: ['🍊', 'Orange'], P: ['🐧', 'Penguin'], Q: ['👑', 'Queen'], R: ['🌈', 'Rainbow'], S: ['☀️', 'Sun'], T: ['🐯', 'Tiger'], U: ['☂️', 'Umbrella'],
  V: ['🎻', 'Violin'], W: ['⌚', 'Watch'], X: ['🎄', 'Xmas tree'], Y: ['🪀', 'Yo-yo'], Z: ['🦓', 'Zebra'],
};

export const LETTERS: TraceItem[] = Object.keys(L).map((ch) => {
  const [emoji, word] = WORDS[ch];
  return {
    key: ch,
    face: ch,
    name: ch,
    strokes: L[ch],
    prompt: `Let's write the letter ${ch}! Start at the green dot.`,
    reward: { emoji, say: `${ch}! ${ch} is for ${word}!` },
  };
});

// ---------- Numbers 0–10 (game 5) ----------

const N: GuideStroke[][] = [
  [arc(M, M, 0.25, 0.38, -90, -450)],
  [poly([0.36, 0.26], [0.54, T], [0.54, B])],
  [join(arc(M, 0.34, 0.23, 0.21, -165, 25), [[0.26, B], [0.76, B]])],
  [join(arc(M, 0.31, 0.21, 0.19, -155, 90), arc(M, 0.69, 0.23, 0.19, -90, 155))],
  [poly([0.6, T], [0.24, 0.64], [0.8, 0.64]), line([0.62, T], [0.62, B])],
  [join([[0.36, T], [0.35, 0.47]], arc(M, 0.65, 0.24, 0.22, -130, 155)), line([0.36, T], [0.74, T])],
  [join(arc(0.56, 0.55, 0.28, 0.43, -75, -180), arc(M, 0.68, 0.22, 0.2, 180, -180))],
  [poly([0.24, T], [0.76, T], [0.4, B])],
  [join(arc(M, 0.31, 0.19, 0.19, -50, -270), arc(M, 0.69, 0.22, 0.19, -90, 270), arc(M, 0.31, 0.19, 0.19, 90, -50))],
  [join(arc(0.48, 0.33, 0.22, 0.21, 0, -360), [[0.7, B]])],
  [poly([0.18, 0.26], [0.3, T], [0.3, B]), arc(0.64, M, 0.18, 0.38, -90, -450)],
];

const NUMBER_NAMES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** What to count after tracing each number. */
export const COUNT_THINGS: { emoji: string; word: string }[] = [
  { emoji: '🪺', word: 'eggs' },
  { emoji: '☀️', word: 'sun' },
  { emoji: '👀', word: 'eyes' },
  { emoji: '🐥', word: 'chicks' },
  { emoji: '🍓', word: 'strawberries' },
  { emoji: '🐟', word: 'fish' },
  { emoji: '🌸', word: 'flowers' },
  { emoji: '⭐', word: 'stars' },
  { emoji: '🐞', word: 'ladybugs' },
  { emoji: '🎈', word: 'balloons' },
  { emoji: '🍎', word: 'apples' },
];
export const numberName = (n: number) => NUMBER_NAMES[n] ?? String(n);

export const NUMBERS: TraceItem[] = N.map((strokes, n) => ({
  key: String(n),
  face: String(n),
  name: NUMBER_NAMES[n],
  strokes,
  prompt: `Let's write the number ${NUMBER_NAMES[n]}! Start at the green dot.`,
  reward: { emoji: COUNT_THINGS[n].emoji, say: `${NUMBER_NAMES[n]}!` },
}));

// ---------- Connect the dots (game 9) ----------

export interface DotPicture {
  key: string;
  name: string;
  emoji: string;
  color: string;
  /** Dots in order, 0–1 box; the last connects back to the first. */
  dots: Pt[];
  say: string;
}

function starDots(): Pt[] {
  const pts = Array.from({ length: 5 }, (_, i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return [0.5 + 0.4 * Math.cos(a), 0.54 + 0.4 * Math.sin(a)] as const;
  });
  return [pts[0], pts[2], pts[4], pts[1], pts[3]];
}

export const DOT_PICTURES: DotPicture[] = [
  { key: 'star', name: 'star', emoji: '⭐', color: '#FFC93C', dots: starDots(), say: 'A star! Twinkle twinkle!' },
  { key: 'house', name: 'house', emoji: '🏠', color: '#FF7A59', dots: [[0.2, 0.86], [0.2, 0.46], [0.5, 0.14], [0.8, 0.46], [0.8, 0.86]], say: 'A house! Home sweet home!' },
  { key: 'fish', name: 'fish', emoji: '🐟', color: '#3A86FF', dots: [[0.12, 0.5], [0.4, 0.26], [0.66, 0.4], [0.88, 0.24], [0.88, 0.76], [0.66, 0.6], [0.4, 0.74]], say: 'A fish! Swim swim!' },
  { key: 'heart', name: 'heart', emoji: '❤️', color: '#FF5A7A', dots: [[0.5, 0.32], [0.3, 0.14], [0.1, 0.36], [0.5, 0.86], [0.9, 0.36], [0.7, 0.14]], say: 'A heart! Lots of love!' },
  { key: 'boat', name: 'boat', emoji: '⛵', color: '#3BCEAC', dots: [[0.1, 0.62], [0.45, 0.62], [0.45, 0.12], [0.8, 0.62], [0.9, 0.62], [0.74, 0.86], [0.26, 0.86]], say: 'A boat! Sail away!' },
  { key: 'tree', name: 'tree', emoji: '🌲', color: '#2E9E5B', dots: [[0.5, 0.1], [0.8, 0.52], [0.6, 0.52], [0.6, 0.9], [0.4, 0.9], [0.4, 0.52], [0.2, 0.52]], say: 'A tree! So tall!' },
  { key: 'rocket', name: 'rocket', emoji: '🚀', color: '#7B61FF', dots: [[0.5, 0.08], [0.66, 0.36], [0.66, 0.7], [0.8, 0.9], [0.5, 0.8], [0.2, 0.9], [0.34, 0.7], [0.34, 0.36]], say: 'A rocket! Three, two, one, blast off!' },
  { key: 'cat', name: 'cat', emoji: '🐱', color: '#FF9F1C', dots: [[0.2, 0.12], [0.38, 0.32], [0.62, 0.32], [0.8, 0.12], [0.84, 0.6], [0.66, 0.86], [0.34, 0.86], [0.16, 0.6]], say: 'A cat! Meow!' },
  { key: 'butterfly', name: 'butterfly', emoji: '🦋', color: '#C75DEB', dots: [[0.5, 0.32], [0.25, 0.1], [0.08, 0.3], [0.25, 0.5], [0.12, 0.82], [0.5, 0.68], [0.88, 0.82], [0.75, 0.5], [0.92, 0.3], [0.75, 0.1]], say: 'A butterfly! Flap flap!' },
  { key: 'car', name: 'car', emoji: '🚗', color: '#FF5A5F', dots: [[0.08, 0.7], [0.08, 0.5], [0.25, 0.47], [0.37, 0.28], [0.65, 0.28], [0.78, 0.47], [0.92, 0.52], [0.92, 0.7], [0.68, 0.72], [0.32, 0.72]], say: 'A car! Beep beep!' },
];
