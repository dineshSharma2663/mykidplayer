/**
 * Mapping between the library spreadsheet and the Video model. Used by the in-app
 * import/export and by scripts/import-library.ts, so both always agree.
 * Unknown columns are kept in `extra` and written back on export.
 */
import type { PassthroughValue, Video } from '../../domain/entities/Video';
import { isVideoId, shortUrl, thumbnailUrl, verticalThumbnailUrl, watchUrl } from '../../domain/logic/youtubeUrl';
import { suggestTopic, guessLanguage } from '../../domain/logic/topics';

export type CellValue = string | number | boolean | Date | null;

/** Column order of the export. Matches the original library file, plus three app columns. */
export const EXPORT_COLUMNS = [
  'video_id', 'type', 'type_reason', 'title', 'channel', 'duration', 'duration_sec', 'suggested_topic',
  'all_topics', 'language_guess', 'embeddable', 'availability', 'url', 'thumbnail', 'thumbnail_vertical',
  'thumbnail_preview', 'playlists', 'playlist_titles', 'found_via', 'source_rows', 'review_status',
  'enabled', 'age_group', 'notes', 'hidden', 'source', 'added_at',
] as const;

/** Columns the app reads into the model. */
const INTERPRETED = new Set([
  'video_id', 'type', 'title', 'channel', 'duration_sec', 'suggested_topic', 'all_topics', 'language_guess',
  'embeddable', 'playlists', 'playlist_titles', 'hidden', 'source', 'added_at',
]);
/** Columns rebuilt from the id on export, so they are not kept from the import. */
const DERIVED = new Set(['duration', 'url', 'thumbnail', 'thumbnail_vertical', 'thumbnail_preview']);

const str = (v: CellValue | undefined): string => (v == null ? '' : v instanceof Date ? v.toISOString() : String(v).trim());
const truthy = (v: CellValue | undefined) => v === true || /^(true|yes|y|1)$/i.test(str(v));
const falsy = (v: CellValue | undefined) => v === false || /^(false|no|n|0)$/i.test(str(v));
const list = (v: CellValue | undefined, sep: RegExp) => str(v).split(sep).map((s) => s.trim()).filter(Boolean);

function parseDuration(sec: CellValue | undefined, text: CellValue | undefined): number | undefined {
  if (typeof sec === 'number' && sec > 0) return Math.round(sec);
  const n = Number(str(sec));
  if (n > 0) return Math.round(n);
  const m = str(text).match(/^(?:(\d+):)?(\d+):(\d{2})$/);
  if (!m) return undefined;
  return (Number(m[1] ?? 0) * 3600) + Number(m[2]) * 60 + Number(m[3]);
}

/** Finds the header row (first row with a video_id column) and parses every row under it. */
export function rowsToVideos(rows: CellValue[][]): Video[] {
  const headerIndex = rows.findIndex((r) => r.some((c) => str(c).toLowerCase() === 'video_id'));
  if (headerIndex < 0) return [];
  const headers = rows[headerIndex].map((c) => str(c).toLowerCase());
  const videos: Video[] = [];
  const seen = new Set<string>();

  for (const row of rows.slice(headerIndex + 1)) {
    const get = (name: string) => {
      const i = headers.indexOf(name);
      return i >= 0 ? row[i] : undefined;
    };
    const id = str(get('video_id'));
    if (!isVideoId(id) || seen.has(id)) continue;
    seen.add(id);

    const title = str(get('title'));
    const typeText = str(get('type')).toLowerCase();
    const kind = typeText === 'short' || (!typeText && str(get('url')).includes('/shorts/')) ? 'short' : 'video';
    const topic = str(get('suggested_topic')) || suggestTopic(title);
    const extra: Record<string, PassthroughValue> = {};
    headers.forEach((h, i) => {
      if (h && !INTERPRETED.has(h) && !DERIVED.has(h)) {
        const c = row[i];
        extra[h] = c instanceof Date ? c.toISOString() : (c ?? null);
      }
    });

    videos.push({
      id,
      kind,
      title,
      channel: str(get('channel')),
      durationSec: parseDuration(get('duration_sec'), get('duration')),
      topic,
      topics: list(get('all_topics'), /,\s*/).length ? list(get('all_topics'), /,\s*/) : [topic],
      language: str(get('language_guess')) || guessLanguage(title),
      embeddable: !falsy(get('embeddable')),
      playlistIds: list(get('playlists'), /,\s*/),
      playlistTitles: list(get('playlist_titles'), /\s*\|\s*/),
      hidden: truthy(get('hidden')),
      source: str(get('source')) === 'parent' ? 'parent' : 'library',
      addedAt: str(get('added_at')) || undefined,
      extra,
    });
  }
  return videos;
}

const mmss = (s?: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');

/** Header + one row per video, with any extra columns appended at the end. */
export function videosToRows(videos: Video[]): { headers: string[]; rows: CellValue[][]; formulaColumn: number } {
  const extraCols = Array.from(new Set(videos.flatMap((v) => Object.keys(v.extra)))).filter(
    (k) => !(EXPORT_COLUMNS as readonly string[]).includes(k),
  );
  const headers = [...EXPORT_COLUMNS, ...extraCols];

  const rows = videos.map((v) => {
    const values: Record<string, CellValue> = {
      ...v.extra,
      video_id: v.id,
      type: v.kind === 'short' ? 'Short' : 'Regular',
      title: v.title,
      channel: v.channel,
      duration: mmss(v.durationSec),
      duration_sec: v.durationSec ?? null,
      suggested_topic: v.topic,
      all_topics: v.topics.join(', '),
      language_guess: v.language ?? '',
      embeddable: v.embeddable ? 'yes' : 'NO',
      url: v.kind === 'short' ? shortUrl(v.id) : watchUrl(v.id),
      thumbnail: thumbnailUrl(v.id, 'hq'),
      thumbnail_vertical: v.kind === 'short' ? verticalThumbnailUrl(v.id) : '',
      thumbnail_preview: thumbnailUrl(v.id, 'mq'),
      playlists: v.playlistIds.join(', '),
      playlist_titles: v.playlistTitles.join(' | '),
      hidden: v.hidden,
      source: v.source,
      added_at: v.addedAt ?? '',
    };
    return headers.map((h) => values[h] ?? null);
  });
  return { headers, rows, formulaColumn: headers.indexOf('thumbnail_preview') };
}
