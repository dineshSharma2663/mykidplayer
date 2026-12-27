# Path & line drawing games – plan (ages 4–5)

Request: "more drawing games like a path or connecting numbers written in boxes & other similar ones".
Status: **Number Hop built** (see section 7). Everything else is still a plan; open questions are in section 6.

## 1. What we already have (so we don't build it twice)

| Already in the app or plan | What it does | Overlap |
|---|---|---|
| 🐞 Ladybug Trail (built) | Drag through grid boxes; only *some* boxes have numbers; visit every box | A "path through numbered boxes" game already exists |
| ✨ Connect Dots (built) | Join numbered dots 1→2→3 to make a picture | "Connecting numbers", but with dots, not boxes |
| 🌀 Maze (game 10 in `GAMES_PLAN.md`, not built) | Planned as 8 hand-drawn mazes | Section 2 suggests generated mazes instead |
| 🦋 Mirror Butterfly (game 14, not built) | Draw on one side, it mirrors | Not repeated here |

Reusable parts:
- The Ladybug **grid drag**: fast moves are filled in, going back erases, works with finger and mouse.
- The **trail / line drawing** from Connect Dots and Paint.
- The puzzle frame: levels 1–3, 💡 hint ×3, ↩️ undo, 🔄 start again, spoken rules, wiggle on mistakes, stars.
- Seeded puzzle making plus the checker script.

## 2. New games

### A. Grid paths (drag box to box, reuses the Ladybug drag)

| # | Name | How you play | L1 | L2 | L3 | Size |
|---|---|---|---|---|---|---|
| 1 | 🔢 **Number Hop** | **Every** box has a number. Draw one line 1 → 2 → 3 … to the end, never skipping. Counting practice. **ABC mode**: letters A → B → C. | 1–6 (2×3) | 1–9 (3×3) | 1–16 (4×4) | S |
| 2 | 🌈 **Pair Paths** | Pairs of the same picture (🍎…🍎, 🐶…🐶) sit in boxes. Draw a line joining each pair; lines can't cross or share a box. Number version: join 1 to 1, 2 to 2. | 4×4, 2 pairs | 5×5, 3 pairs | 5×5, 4 pairs, **every box filled**, one answer | M–L |
| 3 | 🥕 **Bunny Maze** (replaces the planned hand-drawn Maze) | Drag the bunny to the carrot; walls block the line. Mazes are generated, so there are endless new ones. | 3×3 | 5×5 | 6×6 + collect 3 ⭐ on the way | S–M |

Numbers in Number Hop always sit next to each other (up, down, left or right). The path is a generated snake, so every puzzle can be solved.
Level 3 could also be "count by 2s" (2, 4, 6…) **if** that isn't too hard for 4–5 year olds (question 6.4).

### B. Free lines (draw anywhere, reuses trail drawing)

| # | Name | How you play | L1 | L2 | L3 | Size |
|---|---|---|---|---|---|---|
| 4 | ✏️ **Match Lines** | Two columns of boxes. Draw a line from each left box to its partner. Rounds: number ↔ that many dots, big ↔ small letter, animal ↔ baby / home / food, shape ↔ thing with that shape. | 3 pairs, very different | 4 pairs | 4 pairs, closer choices | M |
| 5 | 🚗 **Draw the Road** | Draw a road from the car to its house, going around rocks and puddles. Then the car drives along your road. | 1 rock | 2–3 things in the way | Pick up a friend on the way | M |
| 6 | 🔳 **Copy the Shape** | A shape is drawn on a 3×3 dot grid. Copy it on your own dot grid; lines snap dot to dot. Builds spatial skills. | 2 lines | 3–4 lines (square, triangle) | 5+ lines, diagonals | S–M |

How lines behave:
- A line that ends on the right box snaps in and turns green.
- A line ending on the wrong box fades, the box wiggles, and the voice explains ("That's 3 dots. Find the number 3!").
- Hints use the same 3 steps as the brain puzzles: say the rule, glow the target, then draw it for the child ("Show me").

## 3. Where they go

A new Play group, **🖍️ Draw a Path**, between ✏️ Trace & Write and 🧩 Match & Sort.
Ladybug Trail stays in 🧠 Brain Puzzles. (Question 6.3.)

## 4. Build order (suggested)

| Phase | Games | Why first |
|---|---|---|
| **D1** | Number Hop (+ ABC mode), Bunny Maze, Match Lines | Closest to the request, mostly reuses existing pieces |
| **D2** | Pair Paths, Copy the Shape | Pair Paths needs a new generator and a uniqueness check for "fill every box" |
| **D3** | Draw the Road | Needs the car to drive along a hand-drawn line, plus collision checks |

Each phase ends with:
- The checker script over 300 seeds per level (every puzzle solvable, hints always finish it).
- Typecheck and lint.
- A test at phone size with touch and mouse.
- No commit unless you ask.

## 5. Risks and gaps

1. **"Connecting numbers written in boxes"** could mean three different games:
   - Number Hop: every box numbered, go in order.
   - Pair Paths with numbers: join 1–1, 2–2.
   - Boxes scattered on a picture, like Connect Dots but with boxes.

   I don't want to guess (question 6.1).
2. **Number Hop vs Ladybug Trail:** both drag through numbered boxes. The difference is that Number Hop numbers every box (counting), while Ladybug numbers a few boxes (planning). If that's too similar for a 4-year-old, one of them should change.
3. **Pair Paths level 3** ("fill every box, one answer") is the hardest to generate quickly on a phone. If it's slow, I'll generate it ahead of time or drop the one-answer rule. The checker will show this.
4. **Draw the Road:** a car following a wobbly finger line needs smoothing. Without it the car jerks, so it's last.
5. **Match Lines with emoji:** some pairs depend on how emoji look, which varies by platform. The same rule as Colour Sorting applies: only pairs that look the same everywhere.

## 6. Questions

1. Which game did you mean by "connecting numbers written in boxes"?
2. Which games go in the first batch?
3. New "🖍️ Draw a Path" group, or put them in existing groups?
4. Count by 2s at Number Hop level 3: yes or no?

## 7. Built: 🐸 Number Hop

The user asked for "15–20 boxes with connection like zigzag".

- **Boxes:** every box has a number, or a letter in ABC mode. L1 is 15 boxes (5 × 3), L2 is 16 (4 × 4), L3 is 20 (5 × 4).
- **Zigzag path:** the 1 → 2 → 3 … path is generated to turn at as many boxes as possible. Over 300 seeds the fewest turns were 69% (L1), 64% (L2) and 78% (L3), versus 0% for a straight row path. The rest are straight because the grid edges force them.
- **One answer:** every puzzle has exactly one answer, and repeated hints always finish it (checked over 300 seeds per level).
- **Modes:** a 1 2 3 / A B C switch under the board.
- **Engine:** Ladybug Trail and Number Hop now share one path engine (`PathGame.tsx`). Each has its own look: Ladybug keeps leaves and badges; Number Hop has big numbers and a solid purple line. Side effect: Ladybug's start box now has a green outline too.
- **Where:** a new Play group, 🖍️ Draw a Path.
- **Not decided yet:** diagonal moves. Every move is up, down, left or right.
