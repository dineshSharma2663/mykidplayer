import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/*
 * Tiny sound effects made in code (no audio files). On the web they are short
 * Web Audio tones; on phones they are light vibrations. Each call takes under 1 ms.
 */

type Note = { f: number; at: number; len: number; type?: OscillatorType; vol?: number };

let ctx: AudioContext | null = null;
let enabled = true;

function audio(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function play(notes: Note[]): void {
  const c = audio();
  if (!c) return;
  const now = c.currentTime;
  for (const n of notes) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.value = n.f;
    const start = now + n.at;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(n.vol ?? 0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + n.len);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + n.len + 0.02);
  }
}

function buzz(kind: 'light' | 'success' | 'soft'): void {
  if (Platform.OS === 'web') return;
  if (kind === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else void Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Soft);
}

export const sfx = {
  setEnabled(on: boolean): void {
    enabled = on;
  },
  /** A tap or pick (colour, tile). */
  tap(): void {
    if (!enabled) return;
    play([{ f: 660, at: 0, len: 0.08, vol: 0.12 }]);
    buzz('light');
  },
  /** A small step done (dot connected, item counted). */
  pop(): void {
    if (!enabled) return;
    play([
      { f: 520, at: 0, len: 0.09, type: 'triangle' },
      { f: 780, at: 0.05, len: 0.1, type: 'triangle' },
    ]);
    buzz('light');
  },
  /** A whole stroke or shape finished. */
  chime(): void {
    if (!enabled) return;
    play([
      { f: 784, at: 0, len: 0.18 },
      { f: 1047, at: 0.09, len: 0.25 },
    ]);
    buzz('soft');
  },
  /** Level complete. */
  success(): void {
    if (!enabled) return;
    play([
      { f: 523, at: 0, len: 0.16, type: 'triangle' },
      { f: 659, at: 0.12, len: 0.16, type: 'triangle' },
      { f: 784, at: 0.24, len: 0.16, type: 'triangle' },
      { f: 1047, at: 0.36, len: 0.4, type: 'triangle' },
    ]);
    buzz('success');
  },
  /** Gentle "not quite" (never a buzzer). */
  soft(): void {
    if (!enabled) return;
    play([{ f: 330, at: 0, len: 0.12, vol: 0.08 }]);
    buzz('soft');
  },
};
