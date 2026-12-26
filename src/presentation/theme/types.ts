export interface Palette {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string;
  danger: string;
  success: string;
  overlay: string;
  shadow: string;
  /** Colours cycled across cards, chips and the tab bar. */
  accents: string[];
  /** Top-of-home hero gradient. */
  hero: string[];
  /** Soft gradient behind screens. */
  wash: string[];
}

export interface ThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  light: Palette;
  dark: Palette;
}

export interface Theme {
  id: string;
  dark: boolean;
  colors: Palette;
  fonts: typeof FONTS;
  radius: { sm: number; md: number; lg: number; xl: number; pill: number };
  space: (n: number) => number;
}

export const FONTS = {
  regular: 'Baloo2_500Medium',
  semibold: 'Baloo2_600SemiBold',
  bold: 'Baloo2_700Bold',
  heavy: 'Baloo2_800ExtraBold',
} as const;
