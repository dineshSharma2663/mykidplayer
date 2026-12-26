import type { ThemeDefinition } from '../types';

export const sunset: ThemeDefinition = {
  id: 'sunset',
  name: 'Sunset',
  emoji: '🌅',
  light: {
    background: '#FFF6F1', backgroundAlt: '#FFEDE3', surface: '#FFFFFF', surfaceAlt: '#FFF0E8',
    text: '#4A2330', textMuted: '#8C6370', border: '#F5DED3', primary: '#F0567A', onPrimary: '#FFFFFF',
    danger: '#D93A3A', success: '#2FA77F', overlay: 'rgba(40,12,22,0.55)', shadow: 'rgba(180,70,90,0.18)',
    accents: ['#F0567A', '#FF8C42', '#FFB347', '#F76E8B', '#FF6F59', '#C9579A', '#FFA07A'],
    hero: ['#FF9A8B', '#FFB88C', '#FFD3A5', '#F9A1BC'], wash: ['#FFF6F1', '#FFF0F2'],
  },
  dark: {
    background: '#24121A', backgroundAlt: '#2E1721', surface: '#3A1D2A', surfaceAlt: '#452334',
    text: '#FFF0F3', textMuted: '#D6A9B6', border: '#5A2D40', primary: '#FF7A98', onPrimary: '#24121A',
    danger: '#FF6B6B', success: '#4FD1A5', overlay: 'rgba(12,3,7,0.7)', shadow: 'rgba(0,0,0,0.45)',
    accents: ['#FF7A98', '#FFA15C', '#FFC46B', '#FF8FA6', '#FF8670', '#E07BB6', '#FFB394'],
    hero: ['#6B2A3A', '#7A3E2C', '#7C5530', '#6B2D55'], wash: ['#24121A', '#2A1520'],
  },
};
