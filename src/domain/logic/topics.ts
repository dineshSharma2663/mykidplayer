/** Keyword rules that suggest a topic from a title. First match is the main topic. */
const RULES: [topic: string, keywords: string[]][] = [
  // Learning topics come first, so an "ABC Song" or a "Numbers Song" lands in Alphabet / Counting, not in Rhymes.
  ['Alphabet', ['abc', 'alphabet', 'phonics', 'letter', 'a to z', 'a for apple', 'varnamala', 'swar', 'vyanjan', 'वर्णमाला', 'अक्षर']],
  [
    'Counting',
    ['number', 'counting', 'count ', 'count to', '123', '1 to 10', '1-10', 'how many', 'math', 'ginti', 'addition', 'subtraction', 'गिनती'],
  ],
  [
    'Festivals & Holidays',
    ['christmas', 'santa', 'xmas', 'diwali', 'holi', 'halloween', 'festival', 'new year', 'easter', 'eid', 'raksha'],
  ],
  [
    'Rhymes & Songs',
    ['rhyme', 'song', 'nursery', 'sing', 'lullaby', 'poem', 'kavita', 'balgeet', 'music', 'dance', 'गीत', 'कविता', 'सॉन्ग', 'गाना'],
  ],
  ['Colours & Shapes', ['color', 'colour', 'shape']],
  [
    'Animals & Nature',
    [
      'animal',
      'bird',
      'sea ',
      'jungle',
      'zoo',
      'parrot',
      'tota',
      'nature',
      'insect',
      'dinosaur',
      'farm',
      'pet',
      'fish',
      'जानवर',
      'पक्षी',
      'मछली',
      'तोता',
    ],
  ],
  ['Fruits, Vegetables & Food', ['fruit', 'vegetable', 'veggie', 'food', 'फल', 'सब्जी']],
  ['Good Habits, Values & Safety', ['habit', 'aadat', 'manners', 'values', 'safety', 'helping', 'मदद', 'आदत']],
  ['General Knowledge & Quiz', ['iq', 'quiz', 'general knowledge', ' gk', 'riddle', 'puzzle', 'brain']],
  [
    'World Around Us',
    ['transport', 'season', 'community helper', 'jobs', 'days of the week', 'continent', 'planet', 'body parts', 'सप्ताह', 'महाद्वीप'],
  ],
  ['Stories & Moral Tales', ['story', 'stories', 'tale', 'kahani', 'moral', 'fable', 'कहानी']],
  ['Cartoon Episodes', ['peppa', 'episode', 'minisode', 'cartoon']],
  ['Craft, Art & Play', ['craft', 'drawing', 'draw ', 'diy', 'activity', 'art ', 'toy', 'lego', 'duplo', 'paint']],
  ['General Learning', ['learn', 'educational', 'preschool', 'vocabulary', 'science', 'facts', 'lesson', 'action words', 'exercise']],
];

export const OTHER_TOPIC = 'Other';

/** Old topic names -> current ones (old sheets and data saved on a device keep working). */
const RENAMED: Record<string, string> = {
  'Alphabet & Phonics': 'Alphabet',
  'Numbers & Maths': 'Counting',
  'Counting & Numbers': 'Counting',
};

export const canonicalTopic = (name: string): string => RENAMED[name] ?? name;

export function suggestTopics(title: string): string[] {
  const text = ` ${title.toLowerCase()} `;
  return RULES.filter(([, kws]) => kws.some((k) => text.includes(k))).map(([t]) => t);
}

export function suggestTopic(title: string): string {
  return suggestTopics(title)[0] ?? OTHER_TOPIC;
}

export function guessLanguage(text: string): string {
  const hasHindi = /[ऀ-ॿ]/.test(text) || /hindi/i.test(text);
  if (!hasHindi) return 'English';
  return /english/i.test(text) ? 'Hindi + English' : 'Hindi';
}
