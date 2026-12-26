import type { ThemeDefinition } from '../types';

export const ocean: ThemeDefinition = {
  id: 'ocean',
  name: 'Ocean',
  emoji: '🐳',
  light: {
    background: '#F2FAFF', backgroundAlt: '#E4F4FF', surface: '#FFFFFF', surfaceAlt: '#EAF6FF',
    text: '#12344D', textMuted: '#557A93', border: '#D5E9F5', primary: '#0E86D4', onPrimary: '#FFFFFF',
    danger: '#E5484D', success: '#1FA97F', overlay: 'rgba(6,26,40,0.55)', shadow: 'rgba(14,90,140,0.18)',
    accents: ['#0E86D4', '#2EC4B6', '#56CFE1', '#4D96FF', '#00B4D8', '#48BFE3', '#5E60CE'],
    hero: ['#7FD3F7', '#8FE3E0', '#A8EEDD', '#9CC9FF'], wash: ['#F2FAFF', '#EAF8FF'],
  },
  dark: {
    background: '#08202F', backgroundAlt: '#0D2A3D', surface: '#11344B', surfaceAlt: '#163E57',
    text: '#EAF7FF', textMuted: '#9EC3D9', border: '#21506C', primary: '#4CC2FF', onPrimary: '#08202F',
    danger: '#FF6B70', success: '#3DDBA9', overlay: 'rgba(0,8,14,0.7)', shadow: 'rgba(0,0,0,0.45)',
    accents: ['#4CC2FF', '#3DDBC8', '#6FE0F0', '#6FA8FF', '#2FC9F0', '#6CCFF0', '#8587EA'],
    hero: ['#0F4C6B', '#11605F', '#145B70', '#1C3F7A'], wash: ['#08202F', '#0B2638'],
  },
};
