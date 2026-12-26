import type { Clock, FileGateway, SheetCodec } from '../ports';
import type { LibraryService, MergeResult } from './LibraryService';

/** Use cases: download the library as a sheet, and import (merge) a sheet. */
export class SheetService {
  constructor(
    private readonly library: LibraryService,
    private readonly codec: SheetCodec,
    private readonly files: FileGateway,
    private readonly clock: Clock,
  ) {}

  async exportLibrary(): Promise<string> {
    const data = await this.codec.build(this.library.getSnapshot().all);
    const fileName = `kids_library_${this.clock.dayKey()}.${this.codec.fileExtension}`;
    await this.files.save(data, fileName, this.codec.mimeType);
    return fileName;
  }

  /** Returns null if the parent cancelled the file picker. */
  async importLibrary(): Promise<MergeResult | null> {
    const file = await this.files.pick([`.${this.codec.fileExtension}`, this.codec.mimeType]);
    if (!file) return null;
    const videos = await this.codec.parse(file);
    return this.library.merge(videos);
  }
}
