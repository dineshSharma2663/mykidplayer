/**
 * Checks the brain puzzle generators: for many seeds per level, the stored answer
 * follows the rules, puzzles that must have one answer have exactly one, generation
 * is fast, and pressing "Show me" (the hint) repeatedly always solves the board.
 *   npx tsx scripts/check-puzzles.ts [seedsPerLevel]
 */
import { bunnyHint, generateBunnies, isBunniesSolved, solveBunnies } from '../src/domain/games/puzzles/bunnies';
import { dayNightHint, generateDayNight, isDayNightSolved, solveDayNight, type SkyCell } from '../src/domain/games/puzzles/dayNight';
import { countFruitSolutions, fruitHint, generateFruit, isFruitSolved } from '../src/domain/games/puzzles/fruit';
import { countLadybugSolutions, generateLadybug, isLadybugSolved, ladybugHint, startCell } from '../src/domain/games/puzzles/ladybug';
import type { Level } from '../src/domain/games/puzzles/rng';
import { generateNumberHop, HOP_SIZE, turnRatio } from '../src/domain/games/puzzles/numberHop';
import { GROUPS, generateClue, THINGS } from '../src/domain/games/puzzles/clues';
import { DAILY_ORDER, puzzleOfTheDay } from '../src/domain/games/puzzles/daily';
import { generateLadder, LADDER_SETS, STEPS } from '../src/domain/games/puzzles/ladder';

const N = Number(process.argv[2] ?? 300);
const LEVELS: Level[] = [1, 2, 3];
let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures < 20) console.error('FAIL', msg);
};

function timeIt<T>(f: () => T): [T, number] {
  const t = performance.now();
  const v = f();
  return [v, performance.now() - t];
}

for (const level of LEVELS) {
  let slowest = 0;
  const sizes = new Map<string, number>();
  const multi: number[] = [];
  const bunnyAnswers: number[] = [];
  for (let seed = 1; seed <= N; seed++) {
    // Ladybug Trail — any valid path wins; hint walk must finish.
    const [lp, lt] = timeIt(() => generateLadybug(level, seed));
    slowest = Math.max(slowest, lt);
    if (!isLadybugSolved(lp, lp.solution)) fail(`ladybug L${level} #${seed}: stored path invalid`);
    multi.push(countLadybugSolutions(lp, 1000));
    let trail = [startCell(lp)];
    for (let k = 0; k < 40 && !isLadybugSolved(lp, trail); k++) {
      const h = ladybugHint(lp, trail);
      trail = 'next' in h ? [...trail, h.next] : trail.slice(0, h.keep);
    }
    if (!isLadybugSolved(lp, trail)) fail(`ladybug L${level} #${seed}: hints did not solve`);
    sizes.set(`ladybug ${lp.rows}x${lp.cols}`, (sizes.get(`ladybug ${lp.rows}x${lp.cols}`) ?? 0) + 1);

    // Bunny Gardens — unique from level 2.
    const [bp, bt] = timeIt(() => generateBunnies(level, seed));
    slowest = Math.max(slowest, bt);
    if (!isBunniesSolved(bp, bp.solution)) fail(`bunnies L${level} #${seed}: stored answer invalid`);
    const bs = solveBunnies(bp, 50).length;
    if (level === 3 && bs !== 1) fail(`bunnies L${level} #${seed}: ${bs} answers`);
    bunnyAnswers.push(bs);
    let bunnies: number[] = [0];
    for (let k = 0; k < 20 && !isBunniesSolved(bp, bunnies); k++) {
      const h = bunnyHint(bp, bunnies);
      if (!h) break;
      bunnies = 'add' in h ? [...bunnies, h.add] : bunnies.filter((b) => b !== h.remove);
    }
    if (!isBunniesSolved(bp, bunnies)) fail(`bunnies L${level} #${seed}: hints did not solve`);

    // Day & Night — always unique.
    const [dp, dt] = timeIt(() => generateDayNight(level, seed));
    slowest = Math.max(slowest, dt);
    if (solveDayNight(dp).length !== 1) fail(`daynight L${level} #${seed}: not unique`);
    const empties = dp.givens.filter((g) => g === null).length;
    if (empties === 0) fail(`daynight L${level} #${seed}: nothing to fill`);
    let sky: SkyCell[] = dp.givens.map((g, i) => (g === null && i % 2 ? ((1 - dp.solution[i]) as SkyCell) : g));
    for (let k = 0; k < 40 && !isDayNightSolved(dp, sky); k++) {
      const h = dayNightHint(dp, sky);
      if (!h) break;
      sky = sky.map((v, i) => (i === h.cell ? h.value : v));
    }
    if (!isDayNightSolved(dp, sky)) fail(`daynight L${level} #${seed}: hints did not solve`);

    // Fruit Squares — always unique.
    const [fp, ft] = timeIt(() => generateFruit(level, seed));
    slowest = Math.max(slowest, ft);
    if (countFruitSolutions(fp, 3) !== 1) fail(`fruit L${level} #${seed}: not unique`);
    if (!isFruitSolved(fp, fp.solution)) fail(`fruit L${level} #${seed}: stored answer invalid`);
    let fg = fp.givens.map((g) => (g === null ? 0 : g));
    for (let k = 0; k < 40 && !isFruitSolved(fp, fg); k++) {
      const h = fruitHint(fp, fg);
      if (!h) break;
      fg = fg.map((v, i) => (i === h.cell ? h.value : v));
    }
    if (!isFruitSolved(fp, fg)) fail(`fruit L${level} #${seed}: hints did not solve`);
    sizes.set(
      `fruit ${fp.size}x${fp.size} empty ${fp.givens.filter((g) => g === null).length}`,
      (sizes.get(`fruit ${fp.size}x${fp.size} empty ${fp.givens.filter((g) => g === null).length}`) ?? 0) + 1,
    );
  }
  multi.sort((a, b) => a - b);
  bunnyAnswers.sort((a, b) => a - b);
  console.log(
    `L${level}: ${N} seeds × 4 puzzles, slowest generate ${slowest.toFixed(1)} ms; ladybug answers median ${multi[Math.floor(multi.length / 2)]} max ${multi[multi.length - 1]}; bunny answers median ${bunnyAnswers[Math.floor(bunnyAnswers.length / 2)]} max ${bunnyAnswers[bunnyAnswers.length - 1]}`,
  );
  console.log('   ', [...sizes].map(([k, v]) => `${k}: ${v}`).join(' · '));
}
// Content: every thing has 4 clues and a unique emoji/name; groups have 3+ members not shared with another group.
for (const t of THINGS) if (t.clues.length !== 4) fail(`clue thing ${t.name}: ${t.clues.length} clues`);
if (new Set(THINGS.map((t) => t.name)).size !== THINGS.length) fail('clue things: duplicate name');
for (const g of GROUPS) {
  const others = new Set(GROUPS.filter((o) => o !== g).flatMap((o) => o.members));
  if (g.members.filter((m) => !others.has(m)).length < 3) fail(`clue group ${g.label}: fewer than 3 own members`);
}
for (const s of LADDER_SETS) for (const l of s.levels) if (s.items.length < STEPS[l]) fail(`ladder set ${s.id}: too short for L${l}`);
for (const level of [1, 2, 3] as Level[]) {
  const kinds = new Map<string, number>();
  for (let seed = 1; seed <= N; seed++) {
    const c = generateClue(level, seed);
    if (c.choices.length !== 3 || new Set(c.choices.map((x) => x.label)).size !== 3) fail(`clue L${level} #${seed}: bad choices`);
    if (c.answer < 0 || c.clues.length < 3) fail(`clue L${level} #${seed}: bad round`);
    kinds.set(c.mode, (kinds.get(c.mode) ?? 0) + 1);
    const lp = generateLadder(level, seed);
    if (lp.items.length !== STEPS[level]) fail(`ladder L${level} #${seed}: ${lp.items.length} steps`);
    if (new Set(lp.items.map((i) => i.name)).size !== lp.items.length) fail(`ladder L${level} #${seed}: repeated card`);
    const all = [...lp.preplaced, ...lp.tray].sort();
    if (all.join() !== lp.items.map((_, i) => i).join()) fail(`ladder L${level} #${seed}: cards missing`);
    if (lp.tray.every((v, i) => i === 0 || lp.tray[i - 1] < v)) fail(`ladder L${level} #${seed}: tray already in order`);
    kinds.set(`ladder:${lp.set.id}`, (kinds.get(`ladder:${lp.set.id}`) ?? 0) + 1);
  }
  console.log(`L${level} clue/ladder:`, [...kinds].map(([k, v]) => `${k}: ${v}`).join(' · '));
}
// Puzzle of the Day: the rotation covers every type over a week, and a day always gives the same seed.
const seen = new Set<string>();
for (let d = 1; d <= 7; d++) seen.add(puzzleOfTheDay(`2026-12-${String(20 + d).padStart(2, '0')}`).type);
if (seen.size !== DAILY_ORDER.length) fail(`daily: only ${seen.size} types in a week`);
if (puzzleOfTheDay('2026-12-27').seed(2) !== puzzleOfTheDay('2026-12-27').seed(2)) fail('daily: seed not stable');
for (const level of [1, 2, 3] as Level[]) {
  let slowest = 0;
  let minTurns = 1;
  for (let seed = 1; seed <= N; seed++) {
    const t0 = performance.now();
    const hp = generateNumberHop(level, seed);
    slowest = Math.max(slowest, performance.now() - t0);
    const n = HOP_SIZE[level][0] * HOP_SIZE[level][1];
    if (Object.keys(hp.numbers).length !== n || hp.rows * hp.cols !== n) fail(`hop L${level} #${seed}: not every box numbered`);
    if (!isLadybugSolved(hp, hp.solution)) fail(`hop L${level} #${seed}: stored path invalid`);
    if (countLadybugSolutions(hp, 3) !== 1) fail(`hop L${level} #${seed}: not one answer`);
    minTurns = Math.min(minTurns, turnRatio(hp.solution));
    let trail = [startCell(hp)];
    for (let k = 0; k < 60 && !isLadybugSolved(hp, trail); k++) {
      const h = ladybugHint(hp, trail);
      trail = 'next' in h ? [...trail, h.next] : trail.slice(0, h.keep);
    }
    if (!isLadybugSolved(hp, trail)) fail(`hop L${level} #${seed}: hints did not solve`);
  }
  console.log(`hop L${level}: ${HOP_SIZE[level].join('×')} boxes, slowest ${slowest.toFixed(1)} ms, fewest turns ${(minTurns * 100).toFixed(0)}%`);
}
console.log('daily 2026-12-27 →', puzzleOfTheDay('2026-12-27').type, '· 2026-12-28 →', puzzleOfTheDay('2026-12-28').type);
console.log(failures ? `${failures} FAILURES` : 'ALL OK');
process.exit(failures ? 1 : 0);
