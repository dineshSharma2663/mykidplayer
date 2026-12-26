export type VideoKind = 'video' | 'short';

export type VideoSource = 'library' | 'parent';

/** A value kept from a sheet column the app does not interpret, so export can write it back. */
export type PassthroughValue = string | number | boolean | null;

/**
 * One playable YouTube item. This is the app's own model: it does not know about
 * spreadsheets, JSON files or YouTube's APIs.
 */
export interface Video {
  id: string;
  kind: VideoKind;
  title: string;
  channel: string;
  durationSec?: number;
  /** Main topic, used for rows and filters. */
  topic: string;
  topics: string[];
  language?: string;
  /** False when the owner disabled embedding: it cannot play inside the app. */
  embeddable: boolean;
  playlistIds: string[];
  playlistTitles: string[];
  /** Hidden by a parent. */
  hidden: boolean;
  source: VideoSource;
  addedAt?: string;
  /** Columns from an imported sheet that the app does not use, kept for export. */
  extra: Record<string, PassthroughValue>;
}

export const isPlayable = (v: Video) => v.embeddable && !v.hidden;
