import type { KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

const KEY = 'search.recent';
const MAX = 8;

export class RecentSearchesService extends Store<{ items: string[] }> {
  constructor(private readonly storage: KeyValueStore) {
    super({ items: [] });
  }

  async init(): Promise<void> {
    this.setState({ items: (await this.storage.get<string[]>(KEY)) ?? [] });
  }

  async remember(query: string): Promise<void> {
    const q = query.trim();
    if (q.length < 2) return;
    const items = [q, ...this.state.items.filter((r) => r !== q)].slice(0, MAX);
    this.setState({ items });
    await this.storage.set(KEY, items);
  }
}
