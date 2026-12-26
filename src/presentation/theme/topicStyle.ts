import type { Palette } from './types';

const EMOJI: Record<string, string> = {
  'Rhymes & Songs': '🎵',
  'Festivals & Holidays': '🎄',
  'Animals & Nature': '🦁',
  'Stories & Moral Tales': '📖',
  'General Knowledge & Quiz': '🧠',
  'Good Habits, Values & Safety': '🌟',
  'General Learning': '🎒',
  'Cartoon Episodes': '📺',
  Alphabet: '🔤',
  'World Around Us': '🌍',
  'Fruits, Vegetables & Food': '🍎',
  'Craft, Art & Play': '🎨',
  Counting: '🔢',
  'Colours & Shapes': '🔷',
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Emoji and accent colour for any topic, including ones added later. */
export function topicStyle(topic: string, colors: Palette) {
  return { emoji: EMOJI[topic] ?? '🎬', color: colors.accents[hash(topic) % colors.accents.length] };
}

const SHORT: Record<string, string> = {
  'Rhymes & Songs': 'Rhymes',
  'Festivals & Holidays': 'Festivals',
  'Animals & Nature': 'Animals',
  'Stories & Moral Tales': 'Stories',
  'General Knowledge & Quiz': 'Quiz',
  'Good Habits, Values & Safety': 'Good Habits',
  'General Learning': 'Learning',
  'Cartoon Episodes': 'Cartoons',
  'World Around Us': 'World',
  'Fruits, Vegetables & Food': 'Food',
  'Craft, Art & Play': 'Crafts',
  'Colours & Shapes': 'Shapes',
};

/** A one-word name for small screens (the full name is kept for screen readers). */
export const shortTopicName = (topic: string): string => SHORT[topic] ?? topic;
