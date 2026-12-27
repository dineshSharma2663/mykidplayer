export interface AppSettings {
  themeId: string;
  darkMode: boolean;
  /** Turns off moving objects and parallax. */
  calmMode: boolean;
  /** Accent of the games voice: American or Indian English. */
  voiceAccent: 'us' | 'in';
}

export const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'rainbow',
  darkMode: false,
  calmMode: false,
  voiceAccent: 'us',
};
