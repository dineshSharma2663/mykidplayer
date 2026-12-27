# Play section – build plan (15 games for ages 4–5)

Source: `RAINBOW_PLAY_GAMES_SPEC.md`. This plan maps that spec onto the real codebase and lists what changes, in what order, and what is still open.

## 0. Which devices (decided)
- **Update:** games are now allowed on laptops and desktops too (mouse or touchpad works like a finger). The switch is `GAMES_TOUCH_ONLY` in `src/presentation/hooks/useIsTouchDevice.ts`; set it to `true` to go back to touch devices only, as described below.
- The Play tab and games show **only on phones and tablets** (iOS/Android apps always; web when the main pointer is a finger).
- Web check: `matchMedia('(pointer: coarse)')`, plus iPads that report a desktop browser (`maxTouchPoints > 1` on "Macintosh"). Re-checked when it changes (e.g. a tablet keyboard is attached).
- Desktop / laptop with a mouse (including touchscreen laptops, whose main pointer is the mouse): no Play tab. Opening a `/game/…` link there shows a friendly "Games are made for phones and tablets 📱" page with a way back.
- Testing uses phone and tablet emulation (375×812, 768×1024), which reports a touch pointer.

## 1. What the app already has (checked)

| Need from the spec | In the app today | Action |
|---|---|---|
| Routes `app/(tabs)/…` | Routes live in `src/app/(tabs)/…` (index, shorts, search, settings) | New: `src/app/(tabs)/play.tsx`, `src/app/game/[id].tsx` |
| Tab bar | Custom `TabBar` with an `ICONS` map, 4 tabs | Add a 5th tab "Play" (🎮 `game-controller` icon) |
| react-native-svg | ✅ installed (added for the sky banner) | Reuse; the sky drawings (`motion/SkyArt.tsx`) show the style |
| react-native-reanimated 4 + worklets | ✅ installed | Snap-back, wiggle, celebrations |
| AsyncStorage | ✅ through the `KeyValueStore` port (`rp:` prefix) | New `GameProgressService`, `PicturesService` on the same port |
| react-native-gesture-handler | ⚠️ only a transitive dependency, no `GestureHandlerRootView` | **Not needed**: use React Native's built-in responder (see 3.2) |
| expo-speech, expo-haptics | ❌ not installed | `npx expo install expo-speech expo-haptics` |
| Sound effects | ❌ no audio library | Synthesised tones (Web Audio on web; haptics on native) – no audio files |
| Screen time | `ScreenTimeService.tick()` is called only by the video player; the time's-up overlay only covers `/watch` and `/short` | Games must tick too, and the overlay must cover `/game/*` |
| Battery rules | `useMotion` + `activity` idle store | Game time only counts while the child is active (not left idle) |
| Parent zone | `src/app/parent/*` behind the PIN | Add a "Games" section (see 6) |
| Categories | Renamed: **Alphabet**, **Counting** (not "Alphabet & Phonics" / "Numbers & Maths") | Update the spec's "Related category" links |

## 2. Gaps and corrections to the spec

1. **Shadow Match on native:** the spec makes shadows by tinting emoji black. That works on the web (`filter: brightness(0)`) but iOS/Android cannot tint colour emoji. → Draw the 20 animals as simple SVG silhouettes, or ship web-first and draw SVG later. (Decision needed: see 8.)
2. **Emoji colours differ by platform:** e.g. 🦋 is blue on Apple but orange on some Android fonts, 🧢 varies. The Colour Sorting lists must only use emoji whose colour is the same everywhere (or SVG objects).
3. **Speech on iPhone Safari:** speech only works after a real tap. The first spoken line must come from a tap (the game card tap does this). Voices load late on web, so pick the voice when it is ready.
4. **Sound effects:** the spec asks for "plonk", "choo-choo", brush sounds but allows no new assets. → Small synthesised tones in code; speech covers words.
5. **Game time vs. the 30 min limit:** the spec says games count. The time's-up text currently says "Now it's time to play…", which conflicts. → New wording for games.
6. **Spec section 5 issues:** the blank screen while fonts load is real (measured earlier: nothing shows until 5 font files load). The "icons show as empty squares" issue does not happen locally; check it on the live Vercel build before fixing.
7. **Commits:** the spec says "commit each phase". Commits happen only when the parent says so; each phase ends with a check and a commit request.

## 3. Architecture

### 3.1 Folders (matching the existing layers)
```
src/domain/games/          pure logic, no React: catalog, levels, trace progress, $P recogniser, dot order, maze hit-test
src/domain/services/       GameProgressService (stars per level), PicturesService (My Pictures)
src/presentation/games/
  shell/                   GameShell, Celebrate, LevelDots, VoiceButton
  engines/                 DrawCanvas, TraceEngine, DragDropEngine, FillEngine, TapToCount
  art/                     SVG drawings: colouring pages, silhouettes, monster, train, mazes
  <game-id>/               one folder per game: screen + content data
src/presentation/screens/PlayScreen.tsx
src/app/(tabs)/play.tsx    -> PlayScreen
src/app/game/[id].tsx      -> lazy-loads the game by id (each game is its own bundle chunk)
src/platform/voice.ts      say(text): expo-speech, rate 0.85, cancels previous
src/platform/sfx.ts        pop/plonk/chime tones + light haptic
```

### 3.2 Touch input
- One small `usePointerTrack` hook on React Native's responder system: works on iOS, Android and web (mouse + touch), tracks only the **first finger** (ignores palms), and gives points in the canvas's own coordinates.
- Web: `touch-action: none` and `overscroll-behavior: none` on every play area; the parent ScrollView is disabled while a finger is down.
- Why not gesture-handler: it would need a root wrapper around the whole app and more native setup, for no gain here.

### 3.3 Engines
| Engine | Core idea | Games |
|---|---|---|
| **DrawCanvas** | Strokes = arrays of points → smoothed SVG paths. Brush colour, size, rainbow and sparkle modes, stamps, undo per stroke, clear, `mirror` option (draws every stroke again flipped). Export strokes as JSON. | 1, 13, 14 |
| **TraceEngine** | Guide = ordered strokes in 0–1 coordinates (scales to any screen). Progress moves forward along a stroke only when the finger is within ~36 px and moving the right way; progress never resets. Green start dot, arrow, numbered strokes, a demo finger after 5 s idle. Modes: `trace`, `dots` (1→2→3), `path` (drag a character inside a wide road). | 3, 4, 5, 9, 10 |
| **DragDropEngine** | Items with home positions; zones with an `accepts(item)` rule. Correct drop snaps in; wrong drop wiggles and floats home. Items ≥ 80 px, zones ≥ 64 px. | 6, 7, 8, 11, 12, 15 |
| **FillEngine** | Line art = list of closed SVG regions; tap a region to fill it. Undo, 🪄 magic colour, done when all regions are filled. | 2 |
| **GameShell** | Back button, 🔊 repeat, level dots, celebration, screen-time tick while active, pause on time's up, speaks the instruction on start. | all |

### 3.4 Data that has to be authored (the biggest effort)
| Content | Amount |
|---|---|
| Letter strokes A–Z (ordered, normalised) | 26 letters, ~60 strokes |
| Number strokes 0–10 | 11 |
| Shape guides | 10 |
| Colouring pages (closed regions) | 10 pages × 5–12 regions |
| Dot-to-dot pictures | 10 |
| Mazes | 8 |
| Jigsaw scenes | 8 (built from the existing sky drawings + emoji) |
| Animal silhouettes (SVG) | 20 (only if native shadows are wanted) |
| Monster + train drawings | 2 |

## 4. Phases

Each phase ends with: typecheck + lint, test at 375×812 and 768×1024 (touch emulation), confirm the Play tab stays hidden on desktop, check that drawing never scrolls or zooms, then ask before committing.

| Phase | Build | Games playable | Size |
|---|---|---|---|
| **0** | Install expo-speech + expo-haptics; voice + sfx helpers; `usePointerTrack`; game time counts toward the daily limit; overlay covers `/game/*` | – | S |
| **1** | Play tab (touch devices only; grid, 4 group headers, stars per card), `/game/[id]`, GameShell, Celebrate, GameProgressService, DrawCanvas, My Pictures | 1 Magic Paint Pad | L |
| **2** | FillEngine, 10 colouring pages, DrawCanvas mirror mode, 6 mirror templates | 2 Colouring Book, 14 Mirror Butterfly | L |
| **3** | TraceEngine (trace mode), shape/letter/number stroke data, tap-to-count | 3 Shapes, 4 ABC, 5 Numbers | L |
| **4** | DragDropEngine, silhouettes, baskets, shape sorter, monster | 6 Shadow Match, 7 Colour Sort, 8 Shape Sorter, 15 Feed the Monster | L |
| **5** | Trace `dots` + `path` modes, jigsaw cutter, pattern rounds | 9 Connect the Dots, 10 Maze, 11 Jigsaw, 12 Pattern Train | L |
| **6** | $P recogniser (multi-stroke) + come-alive animations | 13 Draw the Shape | M |
| **7** | Parent "Games" settings, "Now let's play! 🎮" cards on topic and video pages, polish | – | M |
| **Optional** | Render before fonts load; check the web icon font on the live build | – | S |

## 5. Play tab design
- Hero strip in the same style as Home (sky art, rainbow title "Let's Play!").
- 4 groups: 🎨 Draw & Colour (1, 2, 13, 14) · ✏️ Trace & Write (3, 4, 5, 9) · 🧩 Match & Sort (6, 7, 8, 11) · 🧠 Think & Count (10, 12, 15).
- Cards: 2 columns on phone, 3 on tablet, 4 on desktop; big SVG/emoji art, 1–3 word name, ⭐ count; tap speaks the name, then opens.
- Calm mode, reduced motion and low battery keep the cards still (same `useMotion` rules).

## 6. Parent zone additions
- Game voice and sounds on/off.
- Show/hide each game.
- My Pictures: view, delete, export to device (behind the PIN).
- Reset game progress (with confirm).

## 7. Video ↔ game links (phase 7)
| Category | Game |
|---|---|
| Alphabet | 4 ABC Letter Tracing |
| Counting | 5 Number Tracing, 9 Connect the Dots, 15 Feed the Monster |
| Colours & Shapes | 2 Colouring, 3 Shapes, 7 Colour Sort, 8 Shape Sorter, 13 Draw the Shape |
| Animals & Nature | 6 Shadow Match, 11 Jigsaw |
| Craft, Art & Play | 1 Paint Pad, 14 Mirror Butterfly |
| Fruits, Vegetables & Food | 7 Colour Sort, 15 Feed the Monster |
| General Knowledge & Quiz | 12 Pattern Train |
| General Learning | 10 Maze |

## 8. Open decisions
1. **Branch:** commit the current `feature/alphabet-counting` work first, then start `feature/play-games` from it?
2. **Voice language:** English only, or English + Hindi (the library has many Hindi videos)?
3. **Shadow Match on phones:** draw 20 SVG silhouettes (works everywhere, more work) or web-only emoji shadows first?
4. **Do games share the 30 min/day limit** (spec: yes), or get their own limit in the parent zone?
