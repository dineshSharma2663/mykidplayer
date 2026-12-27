import type { GameId } from '../games/catalog';
import type { KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

const KEY = 'games.progress';

/** Which levels each game has finished (a level key per star). Stars never go down. */
export type GameProgress = Partial<Record<GameId, string[]>>;

export class GameProgressService extends Store<{ byGame: GameProgress }> {
  constructor(private readonly storage: KeyValueStore) {
    super({ byGame: {} });
  }

  async init(): Promise<void> {
    this.setState({ byGame: (await this.storage.get<GameProgress>(KEY)) ?? {} });
  }

  stars(game: GameId): number {
    return this.state.byGame[game]?.length ?? 0;
  }

  isDone(game: GameId, level: string): boolean {
    return this.state.byGame[game]?.includes(level) ?? false;
  }

  /** Marks a level done. Returns true when this earned a new star. */
  async complete(game: GameId, level: string): Promise<boolean> {
    if (this.isDone(game, level)) return false;
    const byGame = { ...this.state.byGame, [game]: [...(this.state.byGame[game] ?? []), level] };
    this.setState({ byGame });
    await this.storage.set(KEY, byGame);
    return true;
  }

  async reset(): Promise<void> {
    this.setState({ byGame: {} });
    await this.storage.set(KEY, {});
  }
}
