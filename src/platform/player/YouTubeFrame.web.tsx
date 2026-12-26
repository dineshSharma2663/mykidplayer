import { useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PlayerHandle, PlayerStatus, YouTubeFrameProps } from './types';

/* Minimal typings for the YouTube IFrame Player API. */
interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  loadVideoById(o: { videoId: string; startSeconds?: number }): void;
  getIframe(): HTMLIFrameElement;
  destroy(): void;
}
interface YTNamespace {
  Player: new (el: HTMLElement, opts: object) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  });
  return apiPromise;
}

const STATUS: Record<number, PlayerStatus> = { [-1]: 'unstarted', 0: 'ended', 1: 'playing', 2: 'paused', 3: 'buffering', 5: 'cued' };

/** The official YouTube embed, with YouTube's own controls turned off (the app draws its own). */
export function YouTubeFrame({ videoId, startAt, onReady, onStatus, onError }: YouTubeFrameProps) {
  const hostRef = useRef<ComponentRef<typeof View>>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const cb = useRef({ onReady, onStatus, onError });
  useEffect(() => {
    cb.current = { onReady, onStatus, onError };
  });
  /** The video the app wants now, and the one the YouTube player actually has. */
  const firstId = useRef(videoId);
  const loadedId = useRef(videoId);
  const wantStart = useRef(startAt);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!host) return;
    const el = document.createElement('div');
    host.appendChild(el);

    // Size the YouTube frame in pixels and follow every size change of its box (rotation,
    // resizing, DevTools device mode). A real resize makes YouTube re-lay out its video inside.
    let sized: HTMLIFrameElement | null = null;
    const sync = () => {
      const iframe = host.querySelector('iframe');
      if (!iframe) return;
      const w = Math.round(host.clientWidth);
      const h = Math.round(host.clientHeight);
      if (iframe === sized && iframe.style.width === `${w}px` && iframe.style.height === `${h}px`) return;
      sized = iframe;
      Object.assign(iframe.style, { position: 'absolute', top: '0', left: '0', border: '0', width: `${w}px`, height: `${h}px` });
    };
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    resizeObserver?.observe(host);
    cb.current.onStatus('loading');

    loadApi().then((YT) => {
      if (cancelled) return;
      loadedId.current = firstId.current;
      const player = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com',
        videoId: firstId.current,
        width: '100%',
        height: '100%',
        playerVars: {
          playsinline: 1,
          controls: 0,
          rel: 0,
          fs: 0,
          disablekb: 1,
          iv_load_policy: 3,
          modestbranding: 1,
          cc_load_policy: 0,
          start: startAt ? Math.floor(startAt) : undefined,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            readyRef.current = true;
            sync();
            const handle: PlayerHandle = {
              play: () => player.playVideo(),
              pause: () => player.pauseVideo(),
              seekTo: (s) => player.seekTo(Math.max(0, s), true),
              getCurrentTime: () => player.getCurrentTime() || 0,
              getDuration: () => player.getDuration() || 0,
            };
            // The app may have moved to another video while the player was starting.
            if (loadedId.current !== firstId.current) {
              loadedId.current = firstId.current;
              player.loadVideoById({ videoId: firstId.current, startSeconds: wantStart.current ?? 0 });
            }
            cb.current.onReady(handle);
          },
          onStateChange: (e: { data: number }) => cb.current.onStatus(STATUS[e.data] ?? 'unstarted'),
          onError: (e: { data: number }) => cb.current.onError(e.data),
        },
      });
      playerRef.current = player;
      sync();
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      readyRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        /* already gone */
      }
      playerRef.current = null;
      el.remove();
    };
    // Created once per mount; later id changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (videoId === firstId.current) return;
    firstId.current = videoId;
    wantStart.current = startAt;
    if (readyRef.current) {
      loadedId.current = videoId;
      playerRef.current?.loadVideoById({ videoId, startSeconds: startAt ?? 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  return <View ref={hostRef} style={styles.host} />;
}

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

const styles = StyleSheet.create({ host: { ...FILL, backgroundColor: '#000', overflow: 'hidden' } });
