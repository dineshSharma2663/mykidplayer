/** Keyword rules that suggest a topic from a title. First match is the main topic. */
const RULES: [topic: string, keywords: string[]][] = [
  ['Festivals & Holidays', ['christmas', 'santa', 'xmas', 'diwali', 'holi', 'halloween', 'festival', 'new year', 'easter', 'eid', 'raksha']],
  ['Rhymes & Songs', ['rhyme', 'song', 'nursery', 'sing', 'lullaby', 'poem', 'kavita', 'balgeet', 'music', 'dance', 'गीत', 'कविता', 'सॉन्ग', 'गाना']],
  ['Alphabet & Phonics', ['abc', 'alphabet', 'phonics', 'letter', 'varnamala', 'swar', 'vyanjan', 'वर्णमाला', 'अक्षर']],
  ['Numbers & Maths', ['number', 'counting', 'count ', '123', 'math', 'ginti', 'addition', 'subtraction', 'गिनती']],
  ['Colours & Shapes', ['color', 'colour', 'shape']],
  ['Animals & Nature', ['animal', 'bird', 'sea ', 'jungle', 'zoo', 'parrot', 'tota', 'nature', 'insect', 'dinosaur', 'farm', 'pet', 'fish', 'जानवर', 'पक्षी', 'मछली', 'तोता']],
  ['Fruits, Vegetables & Food', ['fruit', 'vegetable', 'veggie', 'food', 'फल', 'सब्जी']],
  ['Good Habits, Values & Safety', ['habit', 'aadat', 'manners', 'values', 'safety', 'helping', 'मदद', 'आदत']],
  ['General Knowledge & Quiz', ['iq', 'quiz', 'general knowledge', ' gk', 'riddle', 'puzzle', 'brain']],
  ['World Around Us', ['transport', 'season', 'community helper', 'jobs', 'days of the week', 'continent', 'planet', 'body parts', 'सप्ताह', 'महाद्वीप']],
  ['Stories & Moral Tales', ['story', 'stories', 'tale', 'kahani', 'moral', 'fable', 'कहानी']],
  ['Cartoon Episodes', ['peppa', 'episode', 'minisode', 'cartoon']],
  ['Craft, Art & Play', ['craft', 'drawing', 'draw ', 'diy', 'activity', 'art ', 'toy', 'lego', 'duplo', 'paint']],
  ['General Learning', ['learn', 'educational', 'preschool', 'vocabulary', 'science', 'facts', 'lesson', 'action words', 'exercise']],
];

export const OTHER_TOPIC = 'Other';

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
