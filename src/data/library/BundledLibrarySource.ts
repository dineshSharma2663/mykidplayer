import type { Video } from '@/domain/entities/Video';
import type { LibrarySource } from '@/domain/ports';

/**
 * Starting library bundled with the site. Generated from the Excel file by
 * `npm run import-library`; the app itself never reads Excel at startup.
 */
export class BundledLibrarySource implements LibrarySource {
  async load(): Promise<Video[]> {
    return require('./seed/library.json') as Video[];
  }
}
