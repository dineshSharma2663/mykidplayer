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
  'Alphabet & Phonics': '🔤',
  'World Around Us': '🌍',
  'Fruits, Vegetables & Food': '🍎',
  'Craft, Art & Play': '🎨',
  'Numbers & Maths': '🔢',
  'Colours & Shapes': '🔷',
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Emoji and accent colour for any topic, including ones added later. */
export function topicStyle(topic: string, colors: Palette) {
  return { emoji: EMOJI[topic] ?? '🎬', color: colors.accents[hash(topic) % colors.accents.length] };
}
