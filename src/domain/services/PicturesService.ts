import type { Clock, KeyValueStore } from '../ports';
import { Store } from '../shared/Store';

/** One thing on a drawing: a brush stroke or a stamp. Coordinates are in canvas pixels. */
export type DrawItem =
  | { kind: 'stroke'; brush: 'pen' | 'rainbow' | 'sparkle' | 'eraser'; color: string; size: number; points: number[] }
  | { kind: 'stamp'; emoji: string; x: number; y: number; size: number };

export interface Picture {
  id: string;
  createdAt: string;
  width: number;
  height: number;
  items: DrawItem[];
}

const KEY = 'games.pictures';
/** Oldest pictures drop off past this, so storage never fills up. */
export const MAX_PICTURES = 30;

/** "My Pictures": drawings saved on this device only (strokes, not images, so they stay small). */
export class PicturesService extends Store<{ pictures: Picture[] }> {
  constructor(
    private readonly storage: KeyValueStore,
    private readonly clock: Clock,
  ) {
    super({ pictures: [] });
  }

  async init(): Promise<void> {
    this.setState({ pictures: (await this.storage.get<Picture[]>(KEY)) ?? [] });
  }

  /** Saves a new picture, or updates it if the id already exists. Returns its id. */
  async save(pic: Omit<Picture, 'id' | 'createdAt'> & { id?: string }): Promise<string> {
    const id = pic.id ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const existing = this.state.pictures.find((p) => p.id === id);
    const saved: Picture = { ...pic, id, createdAt: existing?.createdAt ?? new Date(this.clock.now()).toISOString() };
    const pictures = [saved, ...this.state.pictures.filter((p) => p.id !== id)].slice(0, MAX_PICTURES);
    this.setState({ pictures });
    await this.storage.set(KEY, pictures);
    return id;
  }

  async remove(id: string): Promise<void> {
    const pictures = this.state.pictures.filter((p) => p.id !== id);
    this.setState({ pictures });
    await this.storage.set(KEY, pictures);
  }
}
