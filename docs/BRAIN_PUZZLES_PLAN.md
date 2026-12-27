# Brain Puzzles – analysis and build plan

Source: `RAINBOW_PLAY_BRAIN_PUZZLES.md` (8 tiny logic puzzles for ages 4–5, levels 1–3, plus a "Puzzle of the Day").

## 1. What the spec asks for

| # | Kid puzzle | Puzzle type | Main input | Needs |
|---|---|---|---|---|
| 1 | 🐞 Ladybug Trail | one path through numbers, visit every cell | drag across cells | path generator + uniqueness solver |
| 2 | 🐰 Bunny Gardens | one piece per region (+ row, column, no touching) | tap cell | region generator + solver |
| 3 | 🌞🌙 Day & Night | two-symbol balance | tap cell to cycle | generator + solver |
| 4 | 🍎🍌🍇 Fruit Squares | Latin square (kid sudoku) | tap cell → tap fruit (or drag) | Latin square generator + solver |
| 5 | 🧱 Fill the Toy Box | fill a box with blocks | **drag pieces**, tap to rotate | tiling generator, snapping drag |
| 6 | 🐍 Word Snake | letters into a word | drag across letters | word list + layouts |
| 7 | 🔍 Clue Detective | guess from clues | tap answer / next clue | hand-written clue sets |
| 8 | 🪜 Growing Ladder | put pictures in order | **drag cards** onto steps | hand-written sets |

Shared across all of them: 🔊 rule replay, 💡 3-step hint (voice → glow → fill one cell), ↩️ undo, 🔄 restart, live rule checking with a wiggle + voice, no timers or failing, levels 1–3 with automatic level up/down.

Extra features: **Puzzle of the Day** card on Home (same puzzle for everyone on a date), **streak garden** 🌱 (one flower per solved day, never lost), parent share card and parent settings.

## 2. What we already have (reuse)

- `GameShell` (back, title, 🔊, level dots), `Celebrate`, `LevelPicker`, `TouchSurface` (touch + mouse), `voice`, `sfx`, `GameProgressService` (stars), game catalog + Play tab, game time counted in screen time.
- Puzzles 1–4 and 6 are all "grid of big cells" games → one shared **PuzzleGrid** (cell layout, finger→cell mapping, wiggle, glow) covers them.

## 3. Gaps and doubts (need a decision or are not in the app)

1. **Things the spec refers to that don't exist here:** `RAINBOW_PLAY_DAILY_PLAN.md`, "Today's Adventure", `DragDropEngine`, `<Celebration level=...>`. Plan: use our `Celebrate`; build a small drag engine only when we reach Toy Box / Ladder; put the Puzzle of the Day card on Home by itself (no Adventure bonus step, and the 14-day themed schedule in section 3 of the spec can't be followed without the daily plan — use the date-seeded rotation instead).
2. **Voice language:** spec says en-IN + Hindi option; we decided English (en-US) earlier. Keep en-US unless you want en-IN.
3. **Commits:** spec says "commit after each puzzle type"; our rule is commit only when you ask. Also, the first 5 games are still **not committed** on `feature/play-games`.
4. **Puzzle bank:** spec wants 480 puzzles generated offline into JSON. Alternative: generate in the app from a seeded random number (date seed for the daily puzzle, so everyone still gets the same one) and run a script/test that checks thousands of seeds have exactly one solution. Same result, much smaller app, endless practice puzzles. I recommend the seeded approach; Clue Detective, Ladder and Word Snake stay hand-written lists.
5. **Fill the Toy Box** needs real drag-and-drop with snapping and rotation — the biggest single piece of work. **Word Snake** needs reading (spec says show it from level 2 / age 5+).
6. **Parent area items** (puzzle history, lock level, Word Snake off, share card, "solved in X tries") belong with the parent settings we postponed from the first games batch.
7. **Mouse:** all puzzles will work with a mouse/touchpad too, since games are now allowed on laptops.

## 4. Proposed phases

- **Phase A (first batch):** shared puzzle shell (rule, hint ×3, undo, restart, live checks, levels 1–3 with auto level up/down) + PuzzleGrid + seeded generators and solvers + **4 grid puzzles: Ladybug Trail, Bunny Gardens, Day & Night, Fruit Squares**. New Play group 🧠 Brain Puzzles.
- **Phase B:** Clue Detective + Growing Ladder (content-based; Ladder with a simple drag) + **Puzzle of the Day** card + streak garden.
- **Phase C:** Fill the Toy Box (drag engine) + Word Snake.
- **Phase D:** parent additions (history, level lock, toggles, share card).

## 5. Files (Phase A)

- `src/domain/games/puzzles/rng.ts` – seeded random.
- `src/domain/games/puzzles/{ladybug,bunnies,dayNight,fruit}.ts` – generate, validate, solve (count solutions), hint.
- `src/domain/services/PuzzleProgressService.ts` – level per type, recent hint use, solved count.
- `src/presentation/games/puzzles/PuzzleShell.tsx`, `PuzzleGrid.tsx`, one screen per puzzle.
- `scripts/check-puzzles.ts` – generates many seeds per level and asserts exactly one solution.

## 6. Decisions taken (Phase A built)

- First batch: Ladybug Trail, Bunny Gardens, Day & Night, Fruit Squares. Commits only when asked.
- Puzzles are generated in the app from a seed. `npx tsx scripts/check-puzzles.ts 300` checks 300 seeds × 3 levels × 4 puzzles: answers valid, uniqueness where required, hints always reach a solved board.
- Exactly one answer: Day & Night and Fruit Squares (all levels), Bunny Gardens level 3. Any valid answer wins: Ladybug Trail (all levels), Bunny Gardens levels 1–2 (level 2 is picked to have few answers; "one per garden and one per row" can't be made unique reliably). Hints always aim at the answer closest to what the child has done.
- Day & Night level 3: "two suns and two moons" applies to rows **and** columns (the spec's "every line" read that way).
- Level chips 1 · 2 · 3 under the title let a child or grown-up pick a level; the automatic up/down rule still applies.
- Voice: Settings → "Game voice" switches American / Indian English; the app picks the best female voice the device has (natural/enhanced first; male and novelty voices skipped) and says when a device has no Indian English female voice.

## 7. Phase B built

- 🔍 Clue Detective: "What is it?" (4 picture clues, 29 things) and "What group?" (6 groups). L1: answers from different families; L2: same family; L3: same family and the first clue is only heard (👂). A wrong guess reveals the next clue. Group rounds are the same at every level.
- 🪜 Growing Ladder: 12 hand-written sets. L1 3 steps (bottom card placed), L2 4, L3 5. Drag a card or tap card → tap step. A wrong step bounces back with "goes higher/lower". A monkey climbs the ladder at the end.
- Puzzle of the Day: rotation fruit → ladybug → clue → ladder → daynight → bunnies by date; seed = date + type + level, so the same day and level give the same puzzle on every device. The level is the child's current level for that puzzle. Card on Home (after the sky banner) and at the top of Brain Puzzles in Play. Route `/game/daily`.
- Streak garden: last 7 days as plots; a solved day grows a flower, other days are plain soil; total flower count never goes down.
