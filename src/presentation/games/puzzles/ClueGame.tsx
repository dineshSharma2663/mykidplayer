import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { type ClueRound, generateClue } from '@/domain/games/puzzles/clues';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../theme/ThemeProvider';
import { PuzzleFrame, type PuzzleScreenProps, usePuzzleSession, useKeyedState } from './PuzzleFrame';
import { HINT_STYLE, RuleNudge, Wiggle } from './PuzzleGrid';

const NUMBER_WORDS = ['one', 'two', 'three', 'four'];

function ruleFor(round: ClueRound): string {
  if (round.mode === 'group') return `Look at the pictures. ${round.question}`;
  return `Look at the clues. What is it? Guess with as few clues as you can! Clue one: ${round.clues[0].text}`;
}

/** 🔍 Clue Detective: clues appear one by one; tap the answer when you know it. */
export function ClueGame({ daily }: PuzzleScreenProps = {}) {
  const t = useTheme();
  const { contentWidth } = useResponsive();
  const session = usePuzzleSession('clue', daily);
  const round = useMemo(() => generateClue(session.level, session.seed), [session.level, session.seed]);
  const key = `${session.level}-${session.seed}-${session.round}`;
  const [shown, setShown] = useKeyedState(key, () => 1);
  const [tried, setTried] = useKeyedState<number[]>(key, () => []);
  const [found, setFound] = useKeyedState(key, () => false);
  const [glow, setGlow] = useKeyedState<number | null>(key, () => null);
  const [wiggle, setWiggle] = useKeyedState<Record<number, number>>(key, () => ({}));
  const [nudger] = useState(() => new RuleNudge());

  const width = Math.min(contentWidth, 560) - 24;
  const clueSize = Math.min(96, (width - 3 * 10) / 4);
  const choiceSize = Math.min(150, (width - 2 * 12) / 3);
  const more = shown < round.clues.length;
  const clueWord = (n: number) => `${n} clue${n === 1 ? '' : 's'}`;

  const sayClue = (i: number) => {
    const c = round.clues[i];
    voice.say(round.mode === 'what' ? `Clue ${NUMBER_WORDS[i]}: ${c.text}` : `Here's another picture!`);
  };

  const nextClue = (prefix = '') => {
    if (!more) return;
    sfx.pop();
    const c = round.clues[shown];
    voice.say(`${prefix}${round.mode === 'what' ? `Clue ${NUMBER_WORDS[shown]}: ${c.text}` : "Here's another picture!"}`);
    setShown((s) => s + 1);
  };

  const choose = (i: number) => {
    if (found || tried.includes(i)) return;
    if (i === round.answer) {
      sfx.success();
      setFound(() => true);
      setGlow(() => null);
      setTimeout(() => void session.finish(), 900);
      return;
    }
    setTried((x) => [...x, i]);
    if (more) nextClue('Good guess! Here is another clue. ');
    else setWiggle((w) => nudger.nudge([i], 'Not that one. Try another!', w));
  };

  const onHint = () => {
    if (found) return;
    const step = session.nextHint();
    if (step === 1) {
      if (more) nextClue("Let's look carefully. ");
      else voice.say(round.mode === 'what' ? `Let's listen again. ${round.clues.map((c) => c.text).join(' ')}` : `Look at the pictures. ${round.question}`);
    } else if (step === 2) {
      setGlow(() => round.answer);
      voice.say('Look at the glowing one!');
    } else choose(round.answer);
  };

  return (
    <PuzzleFrame
      type="clue"
      session={session}
      rule={ruleFor(round)}
      winEmoji={round.choices[round.answer].emoji}
      winSay={`Yes! ${round.reveal}${round.mode === 'what' ? ` You found it with ${clueWord(shown)}!` : ''}`}
      onHint={onHint}
      canUndo={false}
      onUndo={() => undefined}
    >
      <View style={styles.wrap}>
        <AppText variant="title" center>
          {round.mode === 'what' ? 'What is it?' : 'What group?'}
        </AppText>

        {/* Clue cards */}
        <View style={styles.row}>
          {round.clues.map((c, i) => {
            const open = i < shown;
            const listen = open && i === 0 && round.listenFirst && shown === 1;
            return (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={open ? (round.mode === 'what' ? c.text : `picture ${i + 1}`) : 'hidden clue'}
                onPress={() => (open ? sayClue(i) : undefined)}
                style={[
                  styles.clue,
                  { width: clueSize, height: clueSize * 1.15, borderRadius: t.radius.lg },
                  open
                    ? { backgroundColor: t.colors.surface, borderColor: t.colors.accents[i % t.colors.accents.length] }
                    : { backgroundColor: t.colors.surfaceAlt, borderColor: t.colors.border },
                ]}
              >
                <Text style={{ fontSize: clueSize * 0.5, opacity: open ? 1 : 0.35 }}>{!open ? '❓' : listen ? '👂' : c.emoji}</Text>
              </PressableScale>
            );
          })}
        </View>

        {round.mode === 'what' && !(round.listenFirst && shown === 1) ? (
          <AppText center muted>
            {round.clues[shown - 1].text}
          </AppText>
        ) : null}

        <AppButton label={more ? 'Next clue' : 'No more clues'} icon="search" kind="soft" onPress={() => nextClue()} />

        {/* Answers */}
        <View style={[styles.row, styles.choices]}>
          {round.choices.map((c, i) => {
            const no = tried.includes(i);
            const yes = found && i === round.answer;
            return (
              <Wiggle key={c.label} token={wiggle[i] ?? 0}>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={c.label}
                  onPress={() => choose(i)}
                  style={[
                    styles.choice,
                    {
                      width: choiceSize,
                      height: choiceSize,
                      borderRadius: t.radius.xl,
                      backgroundColor: yes ? '#D7F7D0' : t.colors.surface,
                      borderColor: yes ? '#43A047' : t.colors.border,
                      opacity: no ? 0.35 : 1,
                    },
                    yes && { transform: [{ scale: 1.08 }] },
                    glow === i && HINT_STYLE,
                  ]}
                >
                  <Text style={{ fontSize: choiceSize * 0.45 }}>{c.emoji}</Text>
                  <AppText variant="label" center numberOfLines={1}>
                    {no ? '❌' : c.label}
                  </AppText>
                </PressableScale>
              </Wiggle>
            );
          })}
        </View>
      </View>
    </PuzzleFrame>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  clue: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  choices: { gap: 12, marginTop: 6 },
  choice: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, gap: 2 },
});
