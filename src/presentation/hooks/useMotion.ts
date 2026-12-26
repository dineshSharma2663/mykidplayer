import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { activity } from '../motion/activity';
import { useStore, useStoreValue } from './useStore';

/** True when the device asks for less motion (system setting). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => undefined);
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

type BatteryManager = EventTarget & { level: number; charging: boolean };

/**
 * True when the battery is at 20% or less and not charging. Uses the Battery API,
 * which Chrome and Android browsers have; elsewhere (Safari, native) it stays false.
 */
export function useLowBattery(): boolean {
  const [low, setLow] = useState(false);
  useEffect(() => {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }) : undefined;
    if (Platform.OS !== 'web' || !nav?.getBattery) return;
    let battery: BatteryManager | undefined;
    const update = () => battery && setLow(!battery.charging && battery.level <= 0.2);
    nav
      .getBattery()
      .then((b) => {
        battery = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      })
      .catch(() => undefined);
    return () => {
      battery?.removeEventListener('levelchange', update);
      battery?.removeEventListener('chargingchange', update);
    };
  }, []);
  return low;
}

/**
 * Decides whether decorative motion may run on this screen. Motion stops when the
 * screen is not focused, the page is hidden, Calm mode is on, the system asks
 * for reduced motion, or the battery is low (acts like Calm mode). It also rests
 * after 30 seconds without a touch and wakes on the next one. This keeps battery use low.
 */
export function useMotion(): { enabled: boolean; running: boolean } {
  const { settings } = useServices();
  const { calmMode } = useStore(settings);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const lowBattery = useLowBattery();
  const idle = useStoreValue(activity, (s) => s.idle);
  const [focused, setFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const enabled = !calmMode && !reduced && !lowBattery;
  return { enabled, running: enabled && visible && focused && !idle };
}
