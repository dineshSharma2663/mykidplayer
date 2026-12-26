import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useResponsive } from '../hooks/useResponsive';
import { SkyArt } from '../motion/SkyArt';
import { webStyle } from '../motion/webStyle';
import { useTheme } from '../theme/ThemeProvider';
import { topicStyle } from '../theme/topicStyle';
import { PressableScale } from './PressableScale';

/** What each topic helps a child become, plus a short name for the pill. */
const BENEFIT: Record<string, { emoji: string; label: string; short: string }> = {
  Alphabet: { emoji: '🔤', label: 'Letter-ready', short: 'Alphabet' },
  Counting: { emoji: '🔢', label: 'Number-smart', short: 'Counting' },
  'Rhymes & Songs': { emoji: '😊', label: 'Happier', short: 'Songs' },
  'Stories & Moral Tales': { emoji: '💛', label: 'Kinder', short: 'Stories' },
  'General Knowledge & Quiz': { emoji: '🧠', label: 'Smarter', short: 'Quiz' },
  'Animals & Nature': { emoji: '🦁', label: 'More curious', short: 'Animals' },
  'Festivals & Holidays': { emoji: '🎉', label: 'More joyful', short: 'Festivals' },
  'Good Habits, Values & Safety': { emoji: '🌟', label: 'More confident', short: 'Habits' },
  'Craft, Art & Play': { emoji: '🎨', label: 'More creative', short: 'Crafts' },
  'World Around Us': { emoji: '🌍', label: 'World-wise', short: 'World' },
  'Fruits, Vegetables & Food': { emoji: '🥦', label: 'Healthier', short: 'Food' },
  'Colours & Shapes': { emoji: '🔷', label: 'Sharper eyes', short: 'Shapes' },
  'General Learning': { emoji: '🎒', label: 'School-ready', short: 'Learning' },
  'Cartoon Episodes': { emoji: '😄', label: 'Giggly', short: 'Cartoons' },
};

type Pill = { topic: string; emoji: string; label: string; short: string; color: string };

/** Mixes a #rrggbb colour with white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const mix = (c: number) => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
/** True for bright colours (yellow, mint) that need dark text. */
function isBright(hex: string): boolean {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 175;
}

/**
 * Cinematic Home banner: a hand-drawn sky (moon, planet, stars, clouds, balloons, an
 * aeroplane, flowers on hills) with parallax on scroll, and two rows of glossy pills
 * gliding in opposite directions. Each pill opens its topic.
 * With Calm mode or reduced motion, the art is still and the rows scroll by hand.
 */
export function SkyBanner({
  topics,
  scrollY,
  motion,
  onTopic,
}: {
  topics: { name: string }[];
  /** Page scroll offset, used for the parallax layers. */
  scrollY: Animated.Value;
  motion: { enabled: boolean; running: boolean };
  onTopic: (topic: string) => void;
}) {
  const t = useTheme();
  const { gutter, isPhone } = useResponsive();

  const pills = useMemo<Pill[]>(
    () =>
      topics.map(({ name }) => {
        const b = BENEFIT[name];
        const s = topicStyle(name, t.colors);
        return { topic: name, emoji: b?.emoji ?? s.emoji, label: b?.label ?? name, short: b ? b.short : '', color: s.color };
      }),
    [topics, t.colors],
  );
  const rowA = pills.filter((_, i) => i % 2 === 0);
  const rowB = pills.filter((_, i) => i % 2 === 1);

  // Night sky in dark mode, a golden-hour sky in light mode.
  const sky: [string, string, string, string] = t.dark
    ? ['#0B1033', '#1C1652', '#3A2368', '#6B3A78']
    : ['#6EC6FF', '#9DB8FF', '#F5B8E0', '#FFD8B0'];

  return (
    <View style={{ paddingHorizontal: gutter, paddingVertical: 12 }}>
      <View
        style={[
          styles.card,
          { borderRadius: t.radius.xl, height: isPhone ? 284 : 310 },
          webStyle({ boxShadow: t.dark ? '0 18px 40px rgba(10,6,40,0.55)' : '0 18px 40px rgba(90,80,200,0.25)' }),
        ]}
      >
        <LinearGradient colors={sky} locations={[0, 0.4, 0.75, 1]} style={StyleSheet.absoluteFill} />
        <SkyArt dark={t.dark} accents={t.colors.accents} scrollY={scrollY} running={motion.running} enabled={motion.enabled} />

        {/* Cinematic vignette and a soft light band behind the pills */}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, webStyle({ boxShadow: `inset 0 0 70px rgba(0,0,0,${t.dark ? 0.55 : 0.18})` })]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['transparent', t.dark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.28)', 'transparent']}
          style={[styles.band, { top: isPhone ? 78 : 88 }]}
        />

        <View style={[styles.rows, { top: isPhone ? 84 : 96 }]}>
          <MarqueeRow pills={rowA} running={motion.running} enabled={motion.enabled} onTopic={onTopic} speed={34} />
          <MarqueeRow pills={rowB} running={motion.running} enabled={motion.enabled} onTopic={onTopic} speed={28} reverse />
        </View>
      </View>
    </View>
  );
}

/** One endless row of pills. Pauses while hovered or touched. */
function MarqueeRow({
  pills,
  running,
  enabled,
  onTopic,
  speed,
  reverse,
}: {
  pills: Pill[];
  running: boolean;
  enabled: boolean;
  onTopic: (topic: string) => void;
  /** Pixels per second. */
  speed: number;
  reverse?: boolean;
}) {
  const [copyW, setCopyW] = useState(0);
  const [held, setHeld] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const last = useRef(0);

  // Repeat short lists so one copy is wider than the screen.
  const base = useMemo(() => {
    if (!pills.length) return [];
    let out = pills;
    while (out.length < 7) out = [...out, ...pills];
    return out;
  }, [pills]);

  useEffect(() => {
    // The web uses a CSS animation instead (no JavaScript per frame); see below.
    if (Platform.OS === 'web' || !enabled || !running || held || !copyW) return;
    let alive = true;
    const run = (from: number) => {
      progress.setValue(from);
      Animated.timing(progress, {
        toValue: 1,
        duration: ((1 - from) * copyW * 1000) / speed,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (alive && finished) run(0);
      });
    };
    run(last.current);
    return () => {
      alive = false;
      progress.stopAnimation((v) => (last.current = v));
    };
  }, [enabled, running, held, copyW, speed, progress]);

  if (!base.length) return null;

  // Calm mode / reduced motion: a still row the child can swipe.
  if (!enabled) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {pills.map((p, i) => (
          <PillChip key={i} pill={p} onPress={() => onTopic(p.topic)} index={i} />
        ))}
      </ScrollView>
    );
  }

  const pillEls = (copy: number) =>
    base.map((p, i) => (
      <PillChip key={`${copy}-${i}`} pill={p} onPress={() => onTopic(p.topic)} hidden={copy > 0} index={i} shimmer={running} />
    ));

  const x = progress.interpolate({ inputRange: [0, 1], outputRange: reverse ? [-copyW, 0] : [0, -copyW] });
  return (
    <View
      style={[styles.marquee, webStyle({ maskImage: FADE, WebkitMaskImage: FADE })]}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onTouchStart={() => setHeld(true)}
      onTouchEnd={() => setHeld(false)}
      onTouchCancel={() => setHeld(false)}
    >
      <Animated.View
        style={[
          styles.track,
          Platform.OS === 'web'
            ? [
                styles.cssSlide,
                webStyle({
                  // Until the row is measured, estimate ~150 px per pill so it starts moving at once.
                  animationDuration: `${(copyW || base.length * 150) / speed}s`,
                  animationDirection: reverse ? 'reverse' : 'normal',
                  animationPlayState: running && !held ? 'running' : 'paused',
                }),
              ]
            : { transform: [{ translateX: x }] },
        ]}
      >
        <View style={styles.track} onLayout={(e) => setCopyW(e.nativeEvent.layout.width)}>
          {pillEls(0)}
        </View>
        <View style={styles.track} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {pillEls(1)}
        </View>
      </Animated.View>
    </View>
  );
}

const FADE = 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)';

/** Glossy candy pill: gradient fill, emoji in a white bubble, a gloss highlight and a light sweep. */
function PillChip({
  pill,
  onPress,
  hidden,
  index,
  shimmer,
}: {
  pill: Pill;
  onPress: () => void;
  hidden?: boolean;
  index: number;
  shimmer?: boolean;
}) {
  const t = useTheme();
  const bright = isBright(pill.color);
  const ink = bright ? '#2A1D4F' : '#FFFFFF';
  return (
    <View
      style={[
        styles.pillWrap,
        { borderRadius: t.radius.pill },
        webStyle({ boxShadow: `0 6px 16px ${pill.color}66, 0 2px 0 ${shade(pill.color, -0.25)}` }),
      ]}
    >
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${pill.label}: open ${pill.topic}`}
        focusable={!hidden}
        style={[styles.pill, { borderRadius: t.radius.pill }]}
      >
        <LinearGradient colors={[shade(pill.color, 0.28), pill.color, shade(pill.color, -0.12)]} style={StyleSheet.absoluteFill} />
        <View style={styles.gloss} pointerEvents="none" />
        {shimmer && Platform.OS === 'web' ? (
          <View pointerEvents="none" style={[styles.sweep, webStyle({ animationDelay: `${(index % 5) * 1.1}s` })]} />
        ) : null}
        <View style={styles.bubble}>
          <Text style={styles.emoji}>{pill.emoji}</Text>
        </View>
        <Text style={[styles.label, { fontFamily: t.fonts.heavy, color: ink }, !bright && styles.labelShadow]}>{pill.label}</Text>
        {pill.short && pill.short !== pill.label ? (
          <View style={[styles.tag, { backgroundColor: bright ? 'rgba(42,29,79,0.12)' : 'rgba(255,255,255,0.22)' }]}>
            <Text style={[styles.tagText, { fontFamily: t.fonts.bold, color: ink }]}>{pill.short}</Text>
          </View>
        ) : null}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  band: { position: 'absolute', left: 0, right: 0, height: 128 },
  rows: { position: 'absolute', left: 0, right: 0, gap: 12 },
  marquee: { overflow: 'hidden', paddingVertical: 4 },
  track: { flexDirection: 'row' },
  // Two equal copies side by side: sliding by half the track width loops seamlessly.
  cssSlide: webStyle({
    // Take the width of the pills (both copies), not of the screen, so -50% is exactly one copy.
    width: 'max-content',
    willChange: 'transform',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    animationKeyframes: [{ '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(-50%)' } }],
  }),
  pillWrap: { marginRight: 12 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 6,
    paddingRight: 14,
    height: 46,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  gloss: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 2,
    height: '45%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  sweep: webStyle({
    position: 'absolute',
    top: -10,
    bottom: -10,
    left: 0,
    width: 26,
    // A soft gradient stripe instead of a blur filter (blur is costly to animate).
    backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))',
    animationDuration: '5.5s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
    animationKeyframes: [
      {
        '0%': { transform: 'translateX(-60px) skewX(-20deg)' },
        '35%': { transform: 'translateX(260px) skewX(-20deg)' },
        '100%': { transform: 'translateX(260px) skewX(-20deg)' },
      },
    ],
  }),
  bubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 18 },
  label: { fontSize: 16 },
  labelShadow: { textShadowColor: 'rgba(0,0,0,0.25)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  tagText: { fontSize: 11.5, letterSpacing: 0.3 },
});
