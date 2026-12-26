/** Theme registry. To add a theme: create a file like rainbow.ts and list it here. */
import { forest } from './forest';
import { ocean } from './ocean';
import { rainbow } from './rainbow';
import { sunset } from './sunset';
import type { ThemeDefinition } from '../types';

export const THEMES: ThemeDefinition[] = [rainbow, ocean, sunset, forest];

export const findTheme = (id: string): ThemeDefinition => THEMES.find((t) => t.id === id) ?? rainbow;
