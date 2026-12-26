import { useMemo, useRef } from 'react';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import type { PlaybackEvents } from './VideoPlayer';

/** Connects a player to screen time, resume position and learned durations. */
export function usePlaybackTracking(videoId: string): Required<Omit<PlaybackEvents, 'onEnded'>> {
  const { screenTime, progress, library } = useServices();
  const ticks = useRef(0);

  return useMemo(
    () => ({
      onTick: (pos: number, dur: number) => {
        screenTime.tick(1);
        if (++ticks.current % APP_CONFIG.saveProgressEverySeconds === 0) void progress.save(videoId, pos, dur);
      },
      onStop: (pos: number, dur: number) => {
        if (pos > 0) void progress.save(videoId, pos, dur);
        void screenTime.flush();
      },
      onDuration: (dur: number) => void library.learnDuration(videoId, dur),
    }),
    [videoId, screenTime, progress, library],
  );
}
