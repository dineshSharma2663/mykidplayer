import type { Clock, KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

const KEY = 'games.daily';

interface State {
  /** Days the puzzle of the day was solved ("YYYY-MM-DD"); each grows one flower. */
  solvedDays: string[];
  today: string;
}

/** Puzzle of the Day progress and the streak garden. Flowers are never taken away. */
export class DailyPuzzleService extends Store<State> {
  constructor(
    private readonly storage: KeyValueStore,
    private readonly clock: Clock,
  ) {
    super({ solvedDays: [], today: clock.dayKey() });
  }

  async init(): Promise<void> {
    this.setState({ solvedDays: (await this.storage.get<string[]>(KEY)) ?? [], today: this.clock.dayKey() });
  }

  /** Call when the app comes back to the front: the day may have changed. */
  refresh(): void {
    const today = this.clock.dayKey();
    if (today !== this.state.today) this.setState({ today });
  }

  solvedToday(): boolean {
    return this.state.solvedDays.includes(this.state.today);
  }

  /** Returns true when this grew a new flower. */
  async markSolved(): Promise<boolean> {
    this.refresh();
    if (this.solvedToday()) return false;
    const solvedDays = [...this.state.solvedDays, this.state.today];
    this.setState({ solvedDays });
    await this.storage.set(KEY, solvedDays);
    return true;
  }
}
