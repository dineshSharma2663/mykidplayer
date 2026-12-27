import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import type { GameId } from '@/domain/games/catalog';
import { COUNT_THINGS, LETTERS, NUMBERS, SHAPES, type TraceItem } from '@/domain/games/content/traceContent';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { TapToCount } from '../engines/TapToCount';
import { TraceBoard } from '../engines/TraceBoard';
import { Celebrate } from '../shell/Celebrate';
import { GameShell } from '../shell/GameShell';
import { LevelPicker } from '../shell/LevelPicker';

type Step = 'trace' | 'count' | 'done';

/**
 * One screen for all tracing games: pick an item (shape, letter, number), trace it,
 * optionally count things, celebrate, then go to the next one. Back from a level
 * returns to the picker.
 */
function TraceGame({
  game,
  title,
  items,
  pickPrompt,
  countAfter,
}: {
  game: GameId;
  title: string;
  items: TraceItem[];
  pickPrompt: string;
  /** Numbers game: after tracing, count that many things. */
  countAfter?: boolean;
}) {
  const t = useTheme();
  const { gameProgress } = useServices();
  useStore(gameProgress);
  const [index, setIndex] = useState<number | null>(null);
  const [step, setStep] = useState<Step>('trace');
  const [earned, setEarned] = useState(false);
  const [round, setRound] = useState(0);

  const open = (i: number) => {
    setIndex(i);
    setStep('trace');
    setRound((r) => r + 1);
  };

  if (index === null) {
    return (
      <GameShell title={title} instruction={pickPrompt}>
        <LevelPicker
          items={items.map((it) => ({ key: it.key, face: it.face, label: it.name, done: gameProgress.isDone(game, it.key) }))}
          onPick={open}
        />
      </GameShell>
    );
  }

  const item = items[index];
  const color = t.colors.accents[index % t.colors.accents.length];
  const n = Number(item.key);
  const finish = async () => {
    setEarned(await gameProgress.complete(game, item.key));
    setStep('done');
  };

  return (
    <GameShell
      title={title}
      instruction={step === 'trace' ? item.prompt : undefined}
      level={{ index, total: items.length }}
      onBack={() => setIndex(null)}
      overlay={
        step === 'done' ? (
          <Celebrate
            emoji={item.reward.emoji}
            title={countAfter ? item.face : `${item.name[0].toUpperCase()}${item.name.slice(1)}!`}
            speak={item.reward.say}
            earned={earned}
            onAgain={() => open(index)}
            onNext={() => (index + 1 < items.length ? open(index + 1) : setIndex(null))}
            nextLabel={index + 1 < items.length ? 'Next' : 'All done'}
          />
        ) : null
      }
    >
      <View style={styles.board}>
        {step === 'count' ? (
          <TapToCount count={n} emoji={COUNT_THINGS[n].emoji} word={COUNT_THINGS[n].word} onDone={() => void finish()} />
        ) : (
          <TraceBoard
            key={`${item.key}-${round}`}
            item={item}
            color={color}
            onDone={() => (countAfter && n > 0 ? setStep('count') : void finish())}
          />
        )}
      </View>
    </GameShell>
  );
}

const styles = StyleSheet.create({ board: { flex: 1 } });

export const ShapesGame = () => <TraceGame game="shapes" title="Shape Tracing" items={SHAPES} pickPrompt="Pick a shape to trace!" />;
export const AbcGame = () => <TraceGame game="abc" title="ABC Letters" items={LETTERS} pickPrompt="Pick a letter to write!" />;
export const NumbersGame = () => <TraceGame game="numbers" title="Numbers" items={NUMBERS} pickPrompt="Pick a number to write!" countAfter />;
