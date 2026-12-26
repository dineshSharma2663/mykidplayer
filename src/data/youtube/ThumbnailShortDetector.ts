import type { ShortDetector } from '@/domain/ports';
import { verticalThumbnailUrl } from '@/domain/logic/youtubeUrl';

/**
 * Many Shorts have a vertical "oardefault" thumbnail; normal videos return 404.
 * Not every Short has one, so "false" means "probably not" and the parent can override.
 */
export class ThumbnailShortDetector implements ShortDetector {
  async isShort(videoId: string): Promise<boolean | null> {
    try {
      const res = await fetch(verticalThumbnailUrl(videoId), { method: 'HEAD' });
      if (res.ok) return true;
      return res.status === 404 ? false : null;
    } catch {
      return null;
    }
  }
}
