/**
 * Ports: small interfaces the domain depends on. Implementations live in src/data
 * and are wired together in src/di. Swapping one (for example local storage for a
 * backend) never touches the domain or the screens.
 */
import type { Video } from './entities/Video';

/** Persistent key/value storage (local today, could be a backend later). */
export interface KeyValueStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

/** Where the starting library comes from (bundled JSON today; a sheet URL or API later). */
export interface LibrarySource {
  load(): Promise<Video[]>;
}

export interface VideoMetadata {
  title: string;
  channel: string;
}

/** Looks up title and channel for one video id. */
export interface MetadataProvider {
  fetch(videoId: string): Promise<VideoMetadata>;
}

/** Answers "is this id a Short?". null = could not tell. */
export interface ShortDetector {
  isShort(videoId: string): Promise<boolean | null>;
}

export interface Hasher {
  sha256(text: string): Promise<string>;
  randomSalt(): string;
}

/** Converts between videos and spreadsheet files. */
export interface SheetCodec {
  parse(file: ArrayBuffer): Promise<Video[]>;
  build(videos: Video[]): Promise<Blob | ArrayBuffer>;
  readonly fileExtension: string;
  readonly mimeType: string;
}

/** Lets the user pick a file and saves files for them (differs per platform). */
export interface FileGateway {
  pick(accept: string[]): Promise<ArrayBuffer | null>;
  save(data: Blob | ArrayBuffer, fileName: string, mimeType: string): Promise<void>;
}

export interface SearchIndex {
  rebuild(videos: Video[]): void;
  search(query: string, limit?: number): Video[];
}

export interface Clock {
  now(): number;
  /** Local calendar day, e.g. "2026-12-26". Screen time resets when it changes. */
  dayKey(): string;
}
