import type { Clock, KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

export interface WatchProgress {
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface ProgressState {
  byId: Record<string, WatchProgress>;
}

const KEY = 'progress';
const MAX_ENTRIES = 60;

/** Remembers where each video was left so it can resume and fill "Continue watching". */
export class ProgressService extends Store<ProgressState> {
  constructor(
    private readonly storage: KeyValueStore,
    private readonly clock: Clock,
  ) {
    super({ byId: {} });
  }

  async init(): Promise<void> {
    this.setState({ byId: (await this.storage.get<Record<string, WatchProgress>>(KEY)) ?? {} });
  }

  get(id: string): WatchProgress | undefined {
    return this.state.byId[id];
  }

  /** Where to start: resume unless the video was nearly finished. */
  resumeAt(id: string): number {
    const p = this.state.byId[id];
    if (!p || p.positionSec < 5 || (p.durationSec && p.positionSec > p.durationSec - 10)) return 0;
    return Math.floor(p.positionSec);
  }

  async save(id: string, positionSec: number, durationSec: number): Promise<void> {
    const entries = Object.entries({ ...this.state.byId, [id]: { positionSec, durationSec, updatedAt: this.clock.now() } })
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .slice(0, MAX_ENTRIES);
    const byId = Object.fromEntries(entries);
    this.setState({ byId });
    await this.storage.set(KEY, byId);
  }

  inProgressIds(): string[] {
    return inProgressIds(this.state);
  }
}

/** Ids started but not finished, most recent first. */
export function inProgressIds(state: ProgressState): string[] {
  return Object.entries(state.byId)
    .filter(([, p]) => p.positionSec >= 10 && (!p.durationSec || p.positionSec < p.durationSec - 10))
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([id]) => id);
}
