import { type Level, makeRng, pick, shuffle } from './rng';

/**
 * 🔍 Clue Detective: clues appear one at a time; guess with as few as you can.
 * Two kinds of round:
 *  - "What is it?": picture clues about one thing (wheels → seats → beep → school bus).
 *  - "What group?": member pictures appear one by one; pick the group they belong to.
 * Level 1: three very different answers. Level 2: answers from the same family.
 * Level 3: like level 2, and the first clue is only spoken (listen first).
 */

export interface Clue {
  emoji: string;
  text: string;
}

export interface Choice {
  emoji: string;
  label: string;
}

export interface ClueRound {
  mode: 'what' | 'group';
  question: string;
  clues: Clue[];
  choices: Choice[];
  answer: number;
  /** Said when found, e.g. "It's a bus!" */
  reveal: string;
  /** Level 3: the first clue is heard, not seen. */
  listenFirst: boolean;
}

type Family = 'vehicle' | 'animal' | 'fruit' | 'home' | 'sky';

interface Thing {
  emoji: string;
  name: string;
  /** "a bus", "an apple", "the moon" */
  article: string;
  family: Family;
  clues: Clue[];
}

const T = (emoji: string, name: string, article: string, family: Family, clues: [string, string][]): Thing => ({
  emoji,
  name,
  article,
  family,
  clues: clues.map(([e, text]) => ({ emoji: e, text })),
});

export const THINGS: Thing[] = [
  // Vehicles
  T('🚌', 'bus', 'a bus', 'vehicle', [
    ['🛞', 'It has wheels.'],
    ['🪑', 'It has lots of seats.'],
    ['📣', 'It goes beep beep!'],
    ['🏫', 'It is big and yellow, and takes children to school.'],
  ]),
  T('🚲', 'bicycle', 'a bicycle', 'vehicle', [
    ['🛞', 'It has wheels.'],
    ['🦶', 'You push the pedals with your feet.'],
    ['🔔', 'It goes ring ring!'],
    ['2️⃣', 'It has two wheels and no engine.'],
  ]),
  T('✈️', 'aeroplane', 'an aeroplane', 'vehicle', [
    ['☁️', 'It goes up high.'],
    ['🪽', 'It has wings.'],
    ['🧳', 'People take their bags on it for holidays.'],
    ['🛫', 'It flies in the sky and lands at the airport.'],
  ]),
  T('🚂', 'train', 'a train', 'vehicle', [
    ['🛤️', 'It runs on tracks.'],
    ['🚃', 'It has many carriages.'],
    ['📢', 'It goes choo choo!'],
    ['🚉', 'It stops at the station.'],
  ]),
  T('⛵', 'boat', 'a boat', 'vehicle', [
    ['💧', 'It goes on water.'],
    ['🌬️', 'The wind can push it.'],
    ['⚓', 'It has an anchor.'],
    ['🌊', 'It floats on the sea.'],
  ]),
  T('🚒', 'fire engine', 'a fire engine', 'vehicle', [
    ['🛞', 'It has wheels.'],
    ['🔴', 'It is red.'],
    ['🚨', 'It goes nee-naw nee-naw!'],
    ['🔥', 'Firefighters ride it to put out fires.'],
  ]),
  T('🚜', 'tractor', 'a tractor', 'vehicle', [
    ['🛞', 'It has big wheels.'],
    ['🌾', 'It works on the farm.'],
    ['🟫', 'It drives through mud.'],
    ['👨‍🌾', 'The farmer drives it in the fields.'],
  ]),
  // Animals
  T('🐄', 'cow', 'a cow', 'animal', [
    ['🌾', 'It eats grass.'],
    ['🏡', 'It lives on a farm.'],
    ['🥛', 'It gives us milk.'],
    ['🔔', 'It says moo!'],
  ]),
  T('🐱', 'cat', 'a cat', 'animal', [
    ['🐾', 'It has soft paws.'],
    ['🧶', 'It likes to play with wool.'],
    ['🥛', 'It drinks milk.'],
    ['😺', 'It says meow!'],
  ]),
  T('🐶', 'dog', 'a dog', 'animal', [
    ['🐾', 'It has four legs.'],
    ['🦴', 'It loves bones.'],
    ['🎾', 'It fetches the ball.'],
    ['🗣️', 'It says woof woof!'],
  ]),
  T('🦆', 'duck', 'a duck', 'animal', [
    ['🪶', 'It has feathers.'],
    ['💧', 'It swims in the pond.'],
    ['🟠', 'It has orange feet.'],
    ['🗣️', 'It says quack quack!'],
  ]),
  T('🐘', 'elephant', 'an elephant', 'animal', [
    ['🦶', 'It is very, very big.'],
    ['👂', 'It has huge ears.'],
    ['💦', 'It sprays water at its friends.'],
    ['🩶', 'It is grey, with a long trunk.'],
  ]),
  T('🐟', 'fish', 'a fish', 'animal', [
    ['💧', 'It lives in water.'],
    ['🫧', 'It makes bubbles.'],
    ['〰️', 'It has fins and a tail.'],
    ['🏊', 'It swims all day and has no legs.'],
  ]),
  T('🐝', 'bee', 'a bee', 'animal', [
    ['🪽', 'It has wings.'],
    ['🌸', 'It visits flowers.'],
    ['🟡', 'It is yellow and black.'],
    ['🍯', 'It makes honey and goes buzz!'],
  ]),
  // Fruit
  T('🍎', 'apple', 'an apple', 'fruit', [
    ['🌳', 'It grows on a tree.'],
    ['🔴', 'It can be red or green.'],
    ['😋', 'It goes crunch when you bite it.'],
    ['🍏', 'It is round, with a little stalk on top.'],
  ]),
  T('🍌', 'banana', 'a banana', 'fruit', [
    ['🌴', 'It grows in a bunch.'],
    ['🟡', 'It is yellow.'],
    ['🐒', 'Monkeys love it.'],
    ['🌙', 'It is long and curvy, and you peel it.'],
  ]),
  T('🍊', 'orange', 'an orange', 'fruit', [
    ['🌳', 'It grows on a tree.'],
    ['🟠', 'Its colour has the same name.'],
    ['🧃', 'We make juice from it.'],
    ['⚪', 'It is round, and you peel it.'],
  ]),
  T('🍇', 'grapes', 'grapes', 'fruit', [
    ['🌿', 'They grow on a vine.'],
    ['🟣', 'They can be purple or green.'],
    ['🔢', 'Many small ones grow together.'],
    ['🫐', 'They grow in a bunch of little balls.'],
  ]),
  T('🍉', 'watermelon', 'a watermelon', 'fruit', [
    ['🟢', 'It is green outside.'],
    ['🔴', 'It is red inside.'],
    ['⚫', 'It has black seeds.'],
    ['💦', 'It is big and juicy, great on a hot day.'],
  ]),
  T('🍓', 'strawberry', 'a strawberry', 'fruit', [
    ['🌱', 'It grows on a small plant.'],
    ['🔴', 'It is red.'],
    ['🍃', 'It has a green leafy hat.'],
    ['❤️', 'It is shaped a bit like a heart, with tiny seeds.'],
  ]),
  // Home things
  T('🛏️', 'bed', 'a bed', 'home', [
    ['🏠', 'It is in your house.'],
    ['🧸', 'Your teddy can sit on it.'],
    ['🌙', 'You use it at night.'],
    ['😴', 'You sleep in it.'],
  ]),
  T('⏰', 'clock', 'a clock', 'home', [
    ['🔢', 'It has numbers.'],
    ['👉', 'It has hands but no fingers.'],
    ['🔔', 'It can ring to wake you up.'],
    ['🕐', 'It tells the time: tick tock!'],
  ]),
  T('☂️', 'umbrella', 'an umbrella', 'home', [
    ['🖐️', 'You hold it in your hand.'],
    ['📂', 'It opens and closes.'],
    ['🌧️', 'You take it out when it rains.'],
    ['☔', 'It keeps you dry.'],
  ]),
  T('🪥', 'toothbrush', 'a toothbrush', 'home', [
    ['🛁', 'It lives in the bathroom.'],
    ['🌅', 'You use it morning and night.'],
    ['🧴', 'You put toothpaste on it.'],
    ['😁', 'It cleans your teeth.'],
  ]),
  T('⚽', 'ball', 'a ball', 'home', [
    ['⚪', 'It is round.'],
    ['🏃', 'You play with it outside.'],
    ['🦶', 'You can kick it.'],
    ['⬆️', 'It bounces up and down.'],
  ]),
  // Sky
  T('☀️', 'sun', 'the sun', 'sky', [
    ['⬆️', 'It is up in the sky.'],
    ['🔥', 'It is very hot.'],
    ['🌅', 'It comes up in the morning.'],
    ['😎', 'It is big and bright and gives us daylight.'],
  ]),
  T('🌙', 'moon', 'the moon', 'sky', [
    ['⬆️', 'It is up in the sky.'],
    ['🌃', 'You see it at night.'],
    ['🌓', 'It changes shape.'],
    ['🚀', 'Astronauts have walked on it.'],
  ]),
  T('🌈', 'rainbow', 'a rainbow', 'sky', [
    ['⬆️', 'It is up in the sky.'],
    ['🌦️', 'You see it after the rain.'],
    ['🎨', 'It has many colours.'],
    ['🌉', 'It looks like a big coloured bridge.'],
  ]),
  T('☁️', 'cloud', 'a cloud', 'sky', [
    ['⬆️', 'It floats in the sky.'],
    ['⚪', 'It is white or grey.'],
    ['🐑', 'It can look fluffy like a sheep.'],
    ['🌧️', 'Rain falls from it.'],
  ]),
];

interface Group {
  emoji: string;
  label: string;
  members: string[];
}

export const GROUPS: Group[] = [
  { emoji: '🍓', label: 'Fruits', members: ['🍎', '🍌', '🍇', '🍉', '🍊', '🍐', '🍒', '🍍'] },
  { emoji: '🐶', label: 'Animals', members: ['🐱', '🐮', '🐷', '🦁', '🐘', '🐵', '🐸', '🐰'] },
  { emoji: '🚗', label: 'Vehicles', members: ['🚌', '🚲', '✈️', '🚂', '🚢', '🚜', '🚒', '🚁'] },
  { emoji: '👕', label: 'Clothes', members: ['👗', '🧦', '👟', '🧢', '🧤', '🧣', '👖', '🩳'] },
  { emoji: '🥕', label: 'Vegetables', members: ['🥦', '🌽', '🍅', '🥒', '🥔', '🧅', '🫑', '🍆'] },
  { emoji: '🧸', label: 'Toys', members: ['🪀', '🪁', '🎈', '🧩', '🪅', '🚂', '⚽', '🎲'] },
];

export function generateClue(level: Level, seed: number): ClueRound {
  const r = makeRng(seed);
  if (r() < 0.5) {
    // What is it?
    const thing = pick(r, THINGS);
    const pool = THINGS.filter((x) => x !== thing && (level === 1 ? x.family !== thing.family : x.family === thing.family));
    const others = level === 1 ? pickDifferentFamilies(r, pool, 2) : shuffle(r, pool).slice(0, 2);
    const choices = shuffle(r, [thing, ...others]);
    return {
      mode: 'what',
      question: 'What is it?',
      clues: thing.clues,
      choices: choices.map((c) => ({ emoji: c.emoji, label: c.name })),
      answer: choices.indexOf(thing),
      reveal: `It's ${thing.article}!`,
      listenFirst: level === 3,
    };
  }
  // What group? (members of one group; a toy train/ball also count as toys, so skip shared emoji)
  const group = pick(r, GROUPS);
  const shared = new Set(GROUPS.filter((g) => g !== group).flatMap((g) => g.members));
  const members = shuffle(
    r,
    group.members.filter((m) => !shared.has(m)),
  ).slice(0, 3);
  const others = shuffle(
    r,
    GROUPS.filter((g) => g !== group),
  ).slice(0, 2);
  const choices = shuffle(r, [group, ...others]);
  return {
    mode: 'group',
    question: `What group are they in? ${choices.map((c) => c.label).join(', or ')}?`,
    clues: members.map((m) => ({ emoji: m, text: '' })),
    choices: choices.map((c) => ({ emoji: c.emoji, label: c.label })),
    answer: choices.indexOf(group),
    reveal: `They are all ${group.label.toLowerCase()}!`,
    listenFirst: false,
  };
}

function pickDifferentFamilies(r: () => number, pool: Thing[], n: number): Thing[] {
  const out: Thing[] = [];
  for (const t of shuffle(r, pool)) {
    if (out.length < n && !out.some((o) => o.family === t.family)) out.push(t);
  }
  return out;
}
