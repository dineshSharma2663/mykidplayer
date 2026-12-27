import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/**
 * Spoken prompts for the games: a clear, warm female voice, in American or Indian
 * English. Each device has different voices, so we pick the best one by name from
 * lists of known pleasant female voices (natural / enhanced first), and never pick
 * known male or novelty voices. Every line cancels the previous one so prompts never
 * pile up. iPhone Safari only allows speech after a tap, so the first line comes from one.
 */

export type Accent = 'us' | 'in';

const LANG: Record<Accent, string> = { us: 'en-US', in: 'en-IN' };

/** Known female voices, best first. Matched against the voice's name or id (lower case). */
const PREFERRED: Record<Accent, string[]> = {
  us: [
    // Edge / Windows natural voices
    'aria online', 'jenny online', 'ava online', 'emma online', 'michelle online', 'ana online',
    // Apple premium / enhanced
    'ava (premium)', 'zoe (premium)', 'ava (enhanced)', 'zoe (enhanced)', 'samantha (enhanced)', 'allison (enhanced)', 'susan (enhanced)',
    // Android Google voices (female)
    'en-us-x-sfg', 'en-us-x-tpf', 'en-us-x-iog', 'en-us-x-tpc',
    // Common defaults
    'google us english', 'samantha', 'ava', 'zoe', 'allison', 'susan', 'microsoft zira', 'nicky',
  ],
  in: [
    'neerja online', 'neerja', 'heera', 'isha (enhanced)', 'veena (enhanced)', 'isha', 'veena',
    'en-in-x-ena', 'en-in-x-ahp', 'en-in-x-cxx',
    'google english (india)', 'google india english',
  ],
};

/** Never used: male and novelty voices. */
const AVOID = [
  'rishi', 'prabhat', 'ravi', 'hemant', 'alex', 'fred', 'daniel', 'aaron', 'arthur', 'gordon', 'evan', 'nathan', 'tom', 'david', 'mark', 'guy',
  'ralph', 'albert', 'bruce', 'junior', 'eddy', 'reed', 'rocko', 'grandpa', 'grandma', 'jacques', 'thomas', 'oliver', 'george', 'ryan', 'christopher',
  'bad news', 'good news', 'bells', 'boing', 'bubbles', 'cellos', 'jester', 'organ', 'trinoids', 'whisper', 'zarvox', 'superstar', 'wobble', 'bahh',
  'en-us-x-iom', 'en-us-x-tpd', 'en-us-x-iol', 'en-in-x-end', 'en-in-x-ene',
];

interface Picked {
  id?: string;
  name: string;
  /** False when the device has no voice for this accent and another English voice is used. */
  exact: boolean;
}

let enabled = true;
let accent: Accent = 'us';
let voices: Speech.Voice[] = [];
let picked: Picked | null = null;
const listeners = new Set<() => void>();

const key = (v: Speech.Voice) => `${v.name} ${v.identifier}`.toLowerCase();
const langOf = (v: Speech.Voice) => v.language.replace('_', '-').toLowerCase();

function choose(): Picked | null {
  if (!voices.length) return null;
  const ok = voices.filter((v) => !AVOID.some((a) => key(v).includes(a)));
  const want = LANG[accent].toLowerCase();

  for (const name of PREFERRED[accent]) {
    const v = ok.find((x) => key(x).includes(name) && langOf(x).startsWith(want.slice(0, 2)));
    if (v) return { id: v.identifier, name: v.name, exact: langOf(v) === want };
  }
  // Any remaining voice of that language, enhanced ones first.
  const same = ok.filter((v) => langOf(v) === want).sort((a, b) => Number(b.quality === Speech.VoiceQuality.Enhanced) - Number(a.quality === Speech.VoiceQuality.Enhanced));
  if (same[0]) return { id: same[0].identifier, name: same[0].name, exact: true };
  // No voice for this accent on the device: fall back to the best American voice.
  if (accent === 'in') {
    const saved = accent;
    accent = 'us';
    const us = choose();
    accent = saved;
    return us ? { ...us, exact: false } : null;
  }
  return null;
}

async function loadVoices(): Promise<void> {
  try {
    voices = await Speech.getAvailableVoicesAsync();
  } catch {
    voices = [];
  }
  picked = choose();
  listeners.forEach((l) => l());
}

// Browsers fill their voice list a moment after load.
if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.addEventListener?.('voiceschanged', () => void loadVoices());
}
void loadVoices();

export const voice = {
  setEnabled(on: boolean): void {
    enabled = on;
    if (!on) void Speech.stop();
  },

  setAccent(next: Accent): void {
    if (next === accent && picked) return;
    accent = next;
    picked = choose();
    listeners.forEach((l) => l());
  },

  /** The voice in use (for the Settings screen), or null while voices load. */
  current(): Picked | null {
    return picked;
  },

  /** Called when the chosen voice changes. Returns an unsubscribe function. */
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  say(text: string): void {
    if (!enabled || !text) return;
    if (!picked && voices.length === 0) void loadVoices();
    void Speech.stop();
    Speech.speak(text, {
      language: picked?.exact === false ? LANG.us : LANG[accent],
      voice: picked?.id,
      // A touch slower and brighter than normal: clear for small children without sounding robotic.
      rate: Platform.OS === 'web' ? 0.9 : 0.88,
      pitch: 1.05,
    });
  },

  stop(): void {
    void Speech.stop();
  },
};

const CHEERS = ['Great job!', 'You did it!', 'Wow!', 'Super star!', 'Amazing!', 'Well done!', 'Yay!'];
let lastCheer = -1;

/** A different cheer each time. */
export function cheer(): string {
  let i = Math.floor(Math.random() * CHEERS.length);
  if (i === lastCheer) i = (i + 1) % CHEERS.length;
  lastCheer = i;
  return CHEERS[i];
}
