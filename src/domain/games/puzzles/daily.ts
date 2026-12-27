import type { PuzzleType } from '../catalog';
import type { Level } from './rng';

/**
 * Puzzle of the Day: one puzzle type per day in a fixed rotation, and a seed made from
 * the date, so everyone at the same level gets the same puzzle on the same day.
 */
export const DAILY_ORDER: PuzzleType[] = ['fruit', 'ladybug', 'clue', 'ladder', 'daynight', 'bunnies'];

/** Days since 1970 for a "YYYY-MM-DD" key. */
export function dayNumber(dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function hashString(s: string): number {
  return [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
}

export function puzzleOfTheDay(dayKey: string): { type: PuzzleType; seed: (level: Level) => number } {
  const type = DAILY_ORDER[((dayNumber(dayKey) % DAILY_ORDER.length) + DAILY_ORDER.length) % DAILY_ORDER.length];
  return { type, seed: (level) => hashString(`${dayKey}:${type}:L${level}`) };
}
