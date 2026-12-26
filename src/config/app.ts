/** App-wide constants. Change the name or defaults here only. */
export const APP_CONFIG = {
  name: 'Rainbow Play',
  tagline: 'Happy videos for little explorers',

  /** PIN used on first launch and after "Forgot PIN". Parents are asked to replace it. */
  defaultPin: '4321',
  pinLength: 4,
  maxPinAttempts: 5,
  pinLockoutSeconds: 30,

  /** Screen time */
  defaultDailyLimitMinutes: 30,
  warnWhenMinutesLeft: 5,
  limitStepMinutes: 5,
  limitMinMinutes: 5,
  limitMaxMinutes: 240,
  extendOptionsMinutes: [15, 30, 60],

  /** Player */
  skipSeconds: 10,
  doubleTapMs: 280,
  controlsHideMs: 3000,
  autoNextSeconds: 6,
  saveProgressEverySeconds: 5,

  /** Topics shown first on Home, each with a videos row and a Shorts row. */
  featuredTopics: ['Alphabet', 'Counting'],

  /** Storage keys are prefixed so a future backend or second app can share storage safely. */
  storagePrefix: 'rp:',
} as const;
