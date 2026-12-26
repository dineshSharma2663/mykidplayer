import { isPlayable, type Video } from '../entities/Video';
import { canonicalTopic } from '../logic/topics';
import type { KeyValueStore, LibrarySource, SearchIndex } from '../ports';
import { Store } from '../shared/Store';

export interface LibraryState {
  ready: boolean;
  /** Every video, hidden ones included (for the Parent Zone). */
  all: Video[];
  /** What children see: not hidden and able to play. */
  visible: Video[];
  regular: Video[];
  shorts: Video[];
  /** Topics with visible videos, biggest first. */
  topics: { name: string; count: number }[];
}

export interface MergeResult {
  added: number;
  updated: number;
  unchanged: number;
}

const LOCAL_KEY = 'library.local';

/**
 * The library = starting videos from a LibrarySource + the device's own records
 * (videos a parent added, hidden flags, learned durations, imported edits).
 * Local records win over the starting data. Nothing here knows about sheets.
 */
export class LibraryService extends Store<LibraryState> {
  private seed: Video[] = [];
  private local: Record<string, Video> = {};
  private byId = new Map<string, Video>();

  constructor(
    private readonly source: LibrarySource,
    private readonly storage: KeyValueStore,
    private readonly searchIndex: SearchIndex,
  ) {
    super({ ready: false, all: [], visible: [], regular: [], shorts: [], topics: [] });
  }

  async init(): Promise<void> {
    const [seed, local] = await Promise.all([this.source.load(), this.storage.get<Record<string, Video>>(LOCAL_KEY)]);
    this.seed = seed;
    this.local = local ?? {};
    this.publish();
  }

  get(id: string): Video | undefined {
    return this.byId.get(id);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  search(query: string): Video[] {
    return this.searchIndex.search(query).filter(isPlayable);
  }

  /** Regular videos to play after/before this one: same playlist, else same topic. */
  queueFor(video: Video): Video[] {
    const pool = this.state.regular;
    const playlist = video.playlistIds[0];
    const byPlaylist = playlist ? pool.filter((v) => v.playlistIds.includes(playlist)) : [];
    if (byPlaylist.length > 1) return byPlaylist;
    const byTopic = pool.filter((v) => v.topic === video.topic);
    return byTopic.length > 1 ? byTopic : pool;
  }

  async setHidden(id: string, hidden: boolean): Promise<void> {
    await this.patch(id, { hidden });
  }

  async add(video: Video): Promise<void> {
    this.local[video.id] = video;
    await this.save();
  }

  /** The player reports duration the first time a video plays; remember it if unknown. */
  async learnDuration(id: string, durationSec: number): Promise<void> {
    const v = this.byId.get(id);
    if (!v || v.durationSec || !durationSec) return;
    await this.patch(id, { durationSec: Math.round(durationSec) });
  }

  /**
   * Merge videos from an imported sheet. New ids are added; known ids take the
   * sheet's values; nothing is ever deleted.
   */
  async merge(incoming: Video[]): Promise<MergeResult> {
    const result: MergeResult = { added: 0, updated: 0, unchanged: 0 };
    for (const v of incoming) {
      const current = this.byId.get(v.id);
      if (!current) {
        this.local[v.id] = v;
        result.added++;
        continue;
      }
      const next: Video = {
        ...current,
        ...v,
        title: v.title || current.title,
        channel: v.channel || current.channel,
        topic: v.topic || current.topic,
        topics: v.topics.length ? v.topics : current.topics,
        durationSec: v.durationSec ?? current.durationSec,
        source: current.source,
        extra: { ...current.extra, ...v.extra },
      };
      if (JSON.stringify(next) === JSON.stringify(current)) {
        result.unchanged++;
      } else {
        this.local[v.id] = next;
        result.updated++;
      }
    }
    await this.save();
    return result;
  }

  private async patch(id: string, patch: Partial<Video>): Promise<void> {
    const v = this.byId.get(id);
    if (!v) return;
    this.local[id] = { ...v, ...patch };
    await this.save();
  }

  private async save(): Promise<void> {
    this.publish();
    await this.storage.set(LOCAL_KEY, this.local);
  }

  private publish(): void {
    const seedIds = new Set(this.seed.map((v) => v.id));
    const merged = this.seed.map((v) => withCurrentTopics(this.local[v.id] ?? v));
    // Videos added on this device come first, newest first.
    const added = Object.values(this.local)
      .filter((v) => !seedIds.has(v.id))
      .sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? ''))
      .map(withCurrentTopics);
    const all = [...added, ...merged];
    this.byId = new Map(all.map((v) => [v.id, v]));

    const visible = all.filter(isPlayable);
    const counts = new Map<string, number>();
    visible.forEach((v) => counts.set(v.topic, (counts.get(v.topic) ?? 0) + 1));

    this.searchIndex.rebuild(all);
    this.setState({
      ready: true,
      all,
      visible,
      regular: visible.filter((v) => v.kind === 'video'),
      shorts: visible.filter((v) => v.kind === 'short'),
      topics: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    });
  }
}

/** Applies topic renames (e.g. "Alphabet & Phonics" -> "Alphabet") to a video. */
function withCurrentTopics(v: Video): Video {
  const topic = canonicalTopic(v.topic);
  const topics = v.topics.map(canonicalTopic);
  if (topic === v.topic && topics.every((x, i) => x === v.topics[i])) return v;
  return { ...v, topic, topics: [...new Set(topics)] };
}
