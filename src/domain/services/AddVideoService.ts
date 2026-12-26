import type { Video, VideoKind } from '../entities/Video';
import { suggestTopic, suggestTopics, guessLanguage } from '../logic/topics';
import { parseYouTubeLink } from '../logic/youtubeUrl';
import type { Clock, MetadataProvider, ShortDetector } from '../ports';
import type { LibraryService } from './LibraryService';

export type DraftResult =
  | { ok: true; draft: VideoDraft }
  | { ok: false; reason: 'invalid' | 'playlist' | 'channel' | 'exists' | 'unavailable' | 'not-embeddable' | 'network' };

export interface VideoDraft {
  id: string;
  kind: VideoKind;
  /** How sure we are about kind: from the link itself, from a check, or a guess. */
  kindSource: 'link' | 'checked' | 'guess';
  title: string;
  channel: string;
  topic: string;
}

export class MetadataError extends Error {
  constructor(public readonly reason: 'unavailable' | 'not-embeddable' | 'network') {
    super(reason);
  }
}

/** Use case: parent pastes a link → we fetch details → parent confirms → saved. */
export class AddVideoService {
  constructor(
    private readonly library: LibraryService,
    private readonly metadata: MetadataProvider,
    private readonly shorts: ShortDetector,
    private readonly clock: Clock,
  ) {}

  async prepare(link: string): Promise<DraftResult> {
    const parsed = parseYouTubeLink(link);
    if (parsed.kind !== 'video' && parsed.kind !== 'short') return { ok: false, reason: parsed.kind };
    const id = parsed.videoId;
    if (this.library.has(id)) return { ok: false, reason: 'exists' };

    try {
      const [meta, isShort] = await Promise.all([
        this.metadata.fetch(id),
        parsed.kind === 'short' ? Promise.resolve(true) : this.shorts.isShort(id),
      ]);
      const kind: VideoKind = isShort ? 'short' : 'video';
      const kindSource = parsed.kind === 'short' ? 'link' : isShort === true ? 'checked' : 'guess';
      return { ok: true, draft: { id, kind, kindSource, title: meta.title, channel: meta.channel, topic: suggestTopic(meta.title) } };
    } catch (e) {
      return { ok: false, reason: e instanceof MetadataError ? e.reason : 'network' };
    }
  }

  async save(draft: VideoDraft): Promise<Video> {
    const video: Video = {
      id: draft.id,
      kind: draft.kind,
      title: draft.title.trim(),
      channel: draft.channel,
      topic: draft.topic,
      topics: Array.from(new Set([draft.topic, ...suggestTopics(draft.title)])),
      language: guessLanguage(draft.title),
      embeddable: true,
      playlistIds: [],
      playlistTitles: [],
      hidden: false,
      source: 'parent',
      addedAt: new Date(this.clock.now()).toISOString(),
      extra: { found_via: 'added in website', type_reason: 'added by parent', availability: 'ok', review_status: 'approved' },
    };
    await this.library.add(video);
    return video;
  }
}
