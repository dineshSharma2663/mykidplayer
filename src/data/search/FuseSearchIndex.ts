import Fuse from 'fuse.js';

import type { Video } from '@/domain/entities/Video';
import type { SearchIndex } from '@/domain/ports';

/** Typo-tolerant search over title, channel and topics (works for Hindi and English). */
export class FuseSearchIndex implements SearchIndex {
  private fuse = new Fuse<Video>([], {
    keys: [
      { name: 'title', weight: 0.6 },
      { name: 'topic', weight: 0.2 },
      { name: 'topics', weight: 0.1 },
      { name: 'channel', weight: 0.1 },
    ],
    threshold: 0.38,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });

  rebuild(videos: Video[]): void {
    this.fuse.setCollection(videos);
  }

  search(query: string, limit = 60): Video[] {
    const q = query.trim();
    return q.length < 2 ? [] : this.fuse.search(q, { limit }).map((r) => r.item);
  }
}
