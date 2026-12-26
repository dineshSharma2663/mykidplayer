export type ParsedLink =
  | { kind: 'video' | 'short'; videoId: string }
  | { kind: 'playlist' | 'channel'; videoId?: undefined }
  | { kind: 'invalid'; videoId?: undefined };

const ID = /^[A-Za-z0-9_-]{11}$/;

export const isVideoId = (id: string | undefined | null): boolean => !!id && ID.test(id);

/** Reads a pasted YouTube link. Only single videos and Shorts are accepted for now. */
export function parseYouTubeLink(input: string): ParsedLink {
  const raw = input.trim();
  if (isVideoId(raw)) return { kind: 'video', videoId: raw };

  let url: URL;
  try {
    url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  } catch {
    return { kind: 'invalid' };
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  const path = url.pathname.replace(/\/+$/, '');

  if (host === 'youtu.be') {
    const id = path.slice(1);
    return isVideoId(id) ? { kind: 'video', videoId: id } : { kind: 'invalid' };
  }
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return { kind: 'invalid' };

  const shorts = path.match(/^\/shorts\/([^/]+)/);
  if (shorts) return isVideoId(shorts[1]) ? { kind: 'short', videoId: shorts[1] } : { kind: 'invalid' };

  const v = url.searchParams.get('v');
  if (path === '/watch' && v && isVideoId(v)) return { kind: 'video', videoId: v };

  const embed = path.match(/^\/(embed|live|v)\/([^/]+)/);
  if (embed && isVideoId(embed[2])) return { kind: 'video', videoId: embed[2] };

  if (path === '/playlist' || url.searchParams.has('list')) return { kind: 'playlist' };
  if (/^\/(@[^/]+|channel\/|c\/|user\/)/.test(path)) return { kind: 'channel' };
  return { kind: 'invalid' };
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const shortUrl = (id: string) => `https://www.youtube.com/shorts/${id}`;

export const thumbnailUrl = (id: string, size: 'mq' | 'hq' | 'sd' | 'maxres' = 'hq') =>
  `https://i.ytimg.com/vi/${id}/${size === 'maxres' ? 'maxresdefault' : `${size}default`}.jpg`;

/** Vertical 1080x1920 thumbnail that many (not all) Shorts have. */
export const verticalThumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/oardefault.jpg`;
