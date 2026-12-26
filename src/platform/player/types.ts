/** What the app needs from a YouTube player, independent of platform. */
export interface PlayerHandle {
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  getCurrentTime(): number;
  getDuration(): number;
}

export type PlayerStatus = 'loading' | 'unstarted' | 'playing' | 'paused' | 'buffering' | 'ended' | 'cued';

export interface YouTubeFrameProps {
  videoId: string;
  startAt?: number;
  onReady: (handle: PlayerHandle) => void;
  onStatus: (status: PlayerStatus) => void;
  /** YouTube error codes: 2 bad id, 5 HTML5 error, 100 removed, 101/150 embedding not allowed. */
  onError: (code: number) => void;
}
