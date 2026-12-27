import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useServices } from '@/di/ContainerProvider';
import { usePageVisible } from '../../hooks/useMotion';
import { useStoreValue } from '../../hooks/useStore';
import { activity } from '../../motion/activity';

/**
 * Game time counts toward the same daily limit as videos. One second is added while
 * the game screen is in front, the page is visible and the child is active (a game
 * left untouched for 30 s stops counting). When time is up the shared overlay covers it.
 */
export function useGameTime(): void {
  const { screenTime } = useServices();
  const visible = usePageVisible();
  const idle = useStoreValue(activity, (s) => s.idle);
  const timesUp = useStoreValue(screenTime, (s) => s.timesUp);
  const [focused, setFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const counting = focused && visible && !idle && !timesUp;
  useEffect(() => {
    if (!counting) return;
    const id = setInterval(() => screenTime.tick(1), 1000);
    return () => {
      clearInterval(id);
      void screenTime.flush();
    };
  }, [counting, screenTime]);
}
