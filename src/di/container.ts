/**
 * Composition root: the only place that knows which implementation backs each port.
 * To add a backend later, swap AsyncStorageKeyValueStore / BundledLibrarySource here.
 */
import { APP_CONFIG } from '@/config/app';
import { PlatformFileGateway } from '@/data/files/FileGateway';
import { BundledLibrarySource } from '@/data/library/BundledLibrarySource';
import { FuseSearchIndex } from '@/data/search/FuseSearchIndex';
import { XlsxSheetCodec } from '@/data/sheet/XlsxSheetCodec';
import { AsyncStorageKeyValueStore } from '@/data/storage/AsyncStorageKeyValueStore';
import { ExpoHasher } from '@/data/system/ExpoHasher';
import { SystemClock } from '@/data/system/SystemClock';
import { OEmbedMetadataProvider } from '@/data/youtube/OEmbedMetadataProvider';
import { ThumbnailShortDetector } from '@/data/youtube/ThumbnailShortDetector';
import { AddVideoService } from '@/domain/services/AddVideoService';
import { GameProgressService } from '@/domain/services/GameProgressService';
import { LibraryService } from '@/domain/services/LibraryService';
import { ParentAuthService } from '@/domain/services/ParentAuthService';
import { PicturesService } from '@/domain/services/PicturesService';
import { PuzzleProgressService } from '@/domain/services/PuzzleProgressService';
import { DailyPuzzleService } from '@/domain/services/DailyPuzzleService';
import { ProgressService } from '@/domain/services/ProgressService';
import { RecentSearchesService } from '@/domain/services/RecentSearchesService';
import { ScreenTimeService } from '@/domain/services/ScreenTimeService';
import { SettingsService } from '@/domain/services/SettingsService';
import { SheetService } from '@/domain/services/SheetService';

export function createContainer() {
  const storage = new AsyncStorageKeyValueStore(APP_CONFIG.storagePrefix);
  const clock = new SystemClock();

  const library = new LibraryService(new BundledLibrarySource(), storage, new FuseSearchIndex());
  const settings = new SettingsService(storage);
  const progress = new ProgressService(storage, clock);
  const screenTime = new ScreenTimeService(storage, clock);
  const parentAuth = new ParentAuthService(storage, new ExpoHasher(), clock);
  const addVideo = new AddVideoService(library, new OEmbedMetadataProvider(), new ThumbnailShortDetector(), clock);
  const recentSearches = new RecentSearchesService(storage);
  const gameProgress = new GameProgressService(storage);
  const pictures = new PicturesService(storage, clock);
  const puzzles = new PuzzleProgressService(storage);
  const daily = new DailyPuzzleService(storage, clock);
  const sheets = new SheetService(library, new XlsxSheetCodec(), new PlatformFileGateway(), clock);

  return {
    library,
    settings,
    progress,
    screenTime,
    parentAuth,
    addVideo,
    sheets,
    recentSearches,
    gameProgress,
    pictures,
    puzzles,
    daily,
    init: () => Promise.all([library.init(), settings.init(), progress.init(), screenTime.init(), recentSearches.init(), gameProgress.init(), pictures.init(), puzzles.init(), daily.init()]),
  };
}

export type Container = ReturnType<typeof createContainer>;
