import { useLocalSearchParams } from 'expo-router';
import type { ComponentType } from 'react';

import { useServices } from '@/di/ContainerProvider';
import type { GameId } from '@/domain/games/catalog';
import { puzzleOfTheDay } from '@/domain/games/puzzles/daily';
import { DotsGame } from '../games/dots/DotsGame';
import { PaintGame } from '../games/paint/PaintGame';
import { BunnyGame } from '../games/puzzles/BunnyGame';
import { ClueGame } from '../games/puzzles/ClueGame';
import { LadderGame } from '../games/puzzles/LadderGame';
import { NumberHopGame } from '../games/puzzles/NumberHopGame';
import type { PuzzleScreenProps } from '../games/puzzles/PuzzleFrame';
import { DayNightGame } from '../games/puzzles/DayNightGame';
import { FruitGame } from '../games/puzzles/FruitGame';
import { LadybugGame } from '../games/puzzles/LadybugGame';
import { TouchOnlyNotice } from '../games/shell/TouchOnlyNotice';
import { AbcGame, NumbersGame, ShapesGame } from '../games/trace/TraceGames';
import { useCanPlayGames } from '../hooks/useIsTouchDevice';
import { EmptyState } from '../components/EmptyState';
import { useStore } from '../hooks/useStore';

const SCREENS: Record<GameId, ComponentType<PuzzleScreenProps>> = {
  paint: PaintGame,
  shapes: ShapesGame,
  abc: AbcGame,
  numbers: NumbersGame,
  dots: DotsGame,
  ladybug: LadybugGame,
  bunnies: BunnyGame,
  daynight: DayNightGame,
  fruit: FruitGame,
  clue: ClueGame,
  ladder: LadderGame,
  hop: NumberHopGame,
};

/** /game/[id]: opens one game (or explains games are touch-only when GAMES_TOUCH_ONLY is on). /game/daily is the Puzzle of the Day. */
export function GameScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const canPlay = useCanPlayGames();
  if (!canPlay) return <TouchOnlyNotice />;
  if (id === 'daily') return <DailyScreen />;
  const Screen = SCREENS[id as GameId];
  if (!Screen) return <EmptyState emoji="🎮" title="Game not found" />;
  return <Screen />;
}

function DailyScreen() {
  const { daily } = useServices();
  const { today } = useStore(daily);
  const pod = puzzleOfTheDay(today);
  const Screen = SCREENS[pod.type];
  // key: a new day opens a fresh board
  return <Screen key={today} daily={pod} />;
}
