import type { PuzzleType } from '../games/catalog';
import type { Level } from '../games/puzzles/rng';
import type { KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

const KEY = 'games.puzzles';

export interface PuzzleTypeProgress {
  level: Level;
  /** Puzzles solved at this level with at most one hint. */
  good: number;
  /** Puzzles at this level that needed "Show me". */
  showMe: number;
  solved: number;
  hintsUsed: number;
}

type State = Partial<Record<PuzzleType, PuzzleTypeProgress>>;

const FRESH: PuzzleTypeProgress = { level: 1, good: 0, showMe: 0, solved: 0, hintsUsed: 0 };

/**
 * Level per brain puzzle. Everyone starts at level 1. Three puzzles solved with at most
 * one hint → next level; two puzzles that needed "Show me" → back one level.
 */
export class PuzzleProgressService extends Store<{ byType: State }> {
  constructor(private readonly storage: KeyValueStore) {
    super({ byType: {} });
  }

  async init(): Promise<void> {
    this.setState({ byType: (await this.storage.get<State>(KEY)) ?? {} });
  }

  get(type: PuzzleType): PuzzleTypeProgress {
    return this.state.byType[type] ?? FRESH;
  }

  level(type: PuzzleType): Level {
    return this.get(type).level;
  }

  /** The child (or a grown-up) picked a level. */
  async setLevel(type: PuzzleType, level: Level): Promise<void> {
    await this.save(type, { ...this.get(type), level, good: 0, showMe: 0 });
  }

  /** Records a solved puzzle; returns the level change, if any. */
  async recordSolve(type: PuzzleType, hints: number, showMe: number): Promise<'up' | 'down' | null> {
    const p = { ...this.get(type), solved: this.get(type).solved + 1, hintsUsed: this.get(type).hintsUsed + hints };
    let change: 'up' | 'down' | null = null;
    if (showMe > 0) {
      p.showMe++;
      if (p.showMe >= 2 && p.level > 1) {
        p.level = (p.level - 1) as Level;
        p.good = 0;
        p.showMe = 0;
        change = 'down';
      }
    } else if (hints <= 1) {
      p.good++;
      if (p.good >= 3 && p.level < 3) {
        p.level = (p.level + 1) as Level;
        p.good = 0;
        p.showMe = 0;
        change = 'up';
      }
    }
    await this.save(type, p);
    return change;
  }

  private async save(type: PuzzleType, p: PuzzleTypeProgress): Promise<void> {
    const byType = { ...this.state.byType, [type]: p };
    this.setState({ byType });
    await this.storage.set(KEY, byType);
  }
}
