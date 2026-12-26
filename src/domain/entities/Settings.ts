export interface AppSettings {
  themeId: string;
  darkMode: boolean;
  /** Turns off moving objects and parallax. */
  calmMode: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'rainbow',
  darkMode: false,
  calmMode: false,
};
