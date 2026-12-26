import { MetadataError } from '@/domain/services/AddVideoService';
import type { MetadataProvider, VideoMetadata } from '@/domain/ports';
import { watchUrl } from '@/domain/logic/youtubeUrl';

/**
 * YouTube's public oEmbed endpoint: no API key, allowed from browsers.
 * 401/403 = owner disabled embedding, 404 = private or deleted.
 */
export class OEmbedMetadataProvider implements MetadataProvider {
  async fetch(videoId: string): Promise<VideoMetadata> {
    let res: Response;
    try {
      res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`);
    } catch {
      throw new MetadataError('network');
    }
    if (res.status === 401 || res.status === 403) throw new MetadataError('not-embeddable');
    if (res.status === 404 || res.status === 400) throw new MetadataError('unavailable');
    if (!res.ok) throw new MetadataError('network');
    const body = (await res.json()) as { title?: string; author_name?: string };
    return { title: body.title ?? 'Untitled', channel: body.author_name ?? '' };
  }
}
