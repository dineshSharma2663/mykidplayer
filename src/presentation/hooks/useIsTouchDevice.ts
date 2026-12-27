import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * True on phones and tablets. The phone/tablet apps always count as touch. On the
 * web it is true when the main pointer is a finger ("pointer: coarse"), plus iPads
 * whose Safari reports a Mac. Desktops and laptops with a mouse (including touchscreen
 * laptops, whose main pointer is the mouse) are false. Updates if that changes.
 */
export function isTouchDevice(): boolean {
  if (Platform.OS !== 'web') return true;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  const iPadAsMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  return iPadAsMac;
}

export function useIsTouchDevice(): boolean {
  const [touch, setTouch] = useState(isTouchDevice);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setTouch(isTouchDevice());
    mq.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return touch;
}

/**
 * Games need touch on phones/tablets, or a mouse/touchpad on laptops and desktops.
 * Set to true to limit the Play tab and games to touch devices only again.
 */
export const GAMES_TOUCH_ONLY = false;

/** Whether the Play tab and games are available on this device. */
export function useCanPlayGames(): boolean {
  const touch = useIsTouchDevice();
  return !GAMES_TOUCH_ONLY || touch;
}
