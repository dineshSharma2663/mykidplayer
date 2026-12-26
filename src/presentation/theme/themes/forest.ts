import type { ThemeDefinition } from '../types';

export const forest: ThemeDefinition = {
  id: 'forest',
  name: 'Forest',
  emoji: '🌳',
  light: {
    background: '#F5FBF2', backgroundAlt: '#EAF6E4', surface: '#FFFFFF', surfaceAlt: '#EEF8EA',
    text: '#1F3A26', textMuted: '#5E7B64', border: '#DCEBD5', primary: '#2E9E5B', onPrimary: '#FFFFFF',
    danger: '#D9534F', success: '#2E9E5B', overlay: 'rgba(10,28,14,0.55)', shadow: 'rgba(40,110,60,0.18)',
    accents: ['#2E9E5B', '#8BC34A', '#F2B134', '#4CAF8E', '#A1C349', '#6BAA75', '#D98C3F'],
    hero: ['#A8E6A1', '#CDEB8B', '#F6E7A6', '#9ED9B5'], wash: ['#F5FBF2', '#F1F9EE'],
  },
  dark: {
    background: '#0F1F14', backgroundAlt: '#14281A', surface: '#1A3322', surfaceAlt: '#203D29',
    text: '#EEF9EF', textMuted: '#A7C9AE', border: '#2C4E36', primary: '#5BD38A', onPrimary: '#0F1F14',
    danger: '#FF6B6B', success: '#5BD38A', overlay: 'rgba(2,8,4,0.7)', shadow: 'rgba(0,0,0,0.45)',
    accents: ['#5BD38A', '#A5D86B', '#F5C35A', '#64C9A5', '#B7D46A', '#86C590', '#E6A35E'],
    hero: ['#24512E', '#3C5A24', '#5E5426', '#24503F'], wash: ['#0F1F14', '#122418'],
  },
};
