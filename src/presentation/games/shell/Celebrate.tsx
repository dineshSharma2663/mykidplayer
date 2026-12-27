import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { useMotion } from '../../hooks/useMotion';
import { useTheme } from '../../theme/ThemeProvider';

const CONFETTI = ['⭐', '🎉', '✨', '🌟', '🎈', '💖', '🌈'];
/** Stable pseudo-random 0–1 per piece (render must be pure). */
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Level-complete moment: confetti, a big emoji, a spoken cheer and Next / Again.
 * In Calm mode (or reduced motion / low battery) the confetti stays out.
 */
export function Celebrate({
  emoji,
  title,
  speak,
  earned,
  onNext,
  onAgain,
  nextLabel = 'Next',
}: {
  emoji: string;
  title: string;
  /** What the voice says (defaults to the title). */
  speak?: string;
  /** A new star was earned. */
  earned?: boolean;
  onNext?: () => void;
  onAgain?: () => void;
  nextLabel?: string;
}) {
  const t = useTheme();
  const motion = useMotion();
  const { width, height } = useWindowDimensions();
  const [pop] = useState(() => new Animated.Value(0));
  const [fall] = useState(() => new Animated.Value(0));
  const native = Platform.OS !== 'web';

  const pieces = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        emoji: CONFETTI[i % CONFETTI.length],
        x: rand(i, 1) * width,
        delay: rand(i, 2) * 0.35,
        spin: (rand(i, 3) - 0.5) * 720,
        size: 18 + rand(i, 4) * 18,
      })),
    [width],
  );

  useEffect(() => {
    sfx.success();
    voice.say(speak ?? title);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: native }).start();
    if (motion.enabled) Animated.timing(fall, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
    // Runs once when the celebration appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: t.dark ? 'rgba(10,8,30,0.72)' : 'rgba(255,255,255,0.78)' }]}>
      {motion.enabled
        ? pieces.map((p, i) => (
            <Animated.Text
              key={i}
              style={[
                styles.piece,
                {
                  left: p.x,
                  fontSize: p.size,
                  opacity: fall.interpolate({ inputRange: [0, p.delay, 0.85, 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
                  transform: [
                    { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-60, height * (0.7 + p.delay)] }) },
                    { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
                  ],
                },
              ]}
            >
              {p.emoji}
            </Animated.Text>
          ))
        : null}
      <View style={[styles.card, { backgroundColor: t.colors.surface, borderRadius: t.radius.xl, shadowColor: t.colors.shadow }]}>
        <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }}>
          <Text style={styles.big}>{emoji}</Text>
        </Animated.View>
        <AppText variant="display" center>
          {title}
        </AppText>
        {earned ? (
          <AppText variant="heading" center color={t.colors.accents[2]}>
            ⭐ You got a star!
          </AppText>
        ) : null}
        <View style={styles.row}>
          {onAgain ? <AppButton label="Again" icon="refresh" kind="soft" onPress={onAgain} /> : null}
          {onNext ? <AppButton label={nextLabel} icon="arrow-forward" onPress={onNext} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 20 },
  piece: { position: 'absolute', top: 0 },
  card: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 28,
    paddingHorizontal: 28,
    maxWidth: 420,
    width: '100%',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  big: { fontSize: 96, lineHeight: 112 },
  row: { flexDirection: 'row', gap: 12, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' },
});
