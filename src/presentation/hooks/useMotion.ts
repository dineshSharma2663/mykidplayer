import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { useStore } from './useStore';

/** True when the device asks for less motion (system setting). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/** True while the page/app is visible to the user. */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const onChange = () => setVisible(document.visibilityState === 'visible');
      document.addEventListener('visibilitychange', onChange);
      return () => document.removeEventListener('visibilitychange', onChange);
    }
    const sub = AppState.addEventListener('change', (s) => setVisible(s === 'active'));
    return () => sub.remove();
  }, []);
  return visible;
}

/**
 * Decides whether decorative motion may run on this screen. Motion stops when the
 * screen is not focused, the page is hidden, Calm mode is on, or the system asks
 * for reduced motion: this keeps battery use low.
 */
export function useMotion(): { enabled: boolean; running: boolean } {
  const { settings } = useServices();
  const { calmMode } = useStore(settings);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [focused, setFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const enabled = !calmMode && !reduced;
  return { enabled, running: enabled && visible && focused };
}
