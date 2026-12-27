import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { isPlayable, type Video } from '@/domain/entities/Video';
import { inProgressIds } from '@/domain/services/ProgressService';
import { AppText } from '../components/AppText';
import { Centered } from '../components/Centered';

import { PressableScale } from '../components/PressableScale';
import { RainbowTitle } from '../components/RainbowTitle';
import { Rail } from '../components/Rail';
import { ScreenBackground } from '../components/ScreenBackground';
import { ShortCard } from '../components/ShortCard';
import { TopicChip } from '../components/TopicChip';
import { SkyBanner } from '../components/SkyBanner';
import { VideoCard } from '../components/VideoCard';
import { DailyPuzzleCard } from '../games/puzzles/DailyPuzzleCard';
import { useCanPlayGames } from '../hooks/useIsTouchDevice';
import { useMotion } from '../hooks/useMotion';
import { useResponsive } from '../hooks/useResponsive';
import { useStore, useStoreValue } from '../hooks/useStore';
import { FloatingObjects } from '../motion/FloatingObjects';
import { HomeVisibility } from '../motion/HomeVisibility';
import { useTheme } from '../theme/ThemeProvider';
import { topicStyle } from '../theme/topicStyle';

type Section =
  | { key: 'explore' }
  | { key: 'chips' }
  | { key: 'daily' }
  | { key: 'continue'; items: Video[] }
  | { key: 'shorts'; items: Video[] }
  | { key: string; topic: string; items: Video[]; shorts?: boolean };

const HERO = 250;
const minutesLeft = (s: { remainingSec: number }) => Math.ceil(s.remainingSec / 60);

export const openVideo = (v: Video) => (v.kind === 'short' ? router.push(`/short/${v.id}`) : router.push(`/watch/${v.id}`));

/** Opens a Short in a feed of that topic's Shorts only. */
export const openShortInTopic = (topic: string) => (v: Video) => router.push(`/short/${v.id}?topic=${encodeURIComponent(topic)}`);

const FEATURED: readonly string[] = APP_CONFIG.featuredTopics;

/** Featured topics first (in config order), then the rest by size. */
export const orderTopics = <T extends { name: string }>(topics: T[]): T[] => [
  ...FEATURED.map((f) => topics.find((x) => x.name === f)).filter((x): x is T => !!x),
  ...topics.filter((x) => !FEATURED.includes(x.name)),
];

export function HomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { library, progress, screenTime } = useServices();
  const lib = useStore(library);
  const prog = useStore(progress);
  const left = useStoreValue(screenTime, minutesLeft);
  const { width, gutter, isPhone } = useResponsive();
  const motion = useMotion();
  const canPlay = useCanPlayGames();
  const [scrollY] = useState(() => new Animated.Value(0));

  // Battery: the hero art and the sky card only animate while they are on screen.
  const { height: winH } = useWindowDimensions();
  const [visibility] = useState(() => new HomeVisibility());
  const onScreen = useStore(visibility);
  useEffect(() => visibility.setFrame(HERO + insets.top, winH), [visibility, insets.top, winH]);
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: Platform.OS !== 'web',
        listener: visibility.onScroll,
      }),
    [scrollY, visibility],
  );

  const cardW = isPhone ? Math.min(width * 0.66, 300) : 300;
  const shortW = isPhone ? 138 : 170;

  const sections = useMemo<Section[]>(() => {
    const cont = inProgressIds(prog)
      .map((id) => library.get(id))
      .filter((v): v is Video => !!v && isPlayable(v) && v.kind === 'video')
      .slice(0, 12);
    // Featured topics (Alphabet, Counting) get a videos row and a Shorts row; the others a videos row.
    const topicRails = orderTopics(lib.topics)
      .flatMap(({ name }) => {
        const videos = { key: `topic:${name}`, topic: name, items: lib.regular.filter((v) => v.topic === name).slice(0, 14) };
        if (!FEATURED.includes(name)) return [videos];
        return [
          videos,
          { key: `topic-shorts:${name}`, topic: name, shorts: true, items: lib.shorts.filter((v) => v.topic === name).slice(0, 20) },
        ];
      })
      .filter((s) => s.items.length);
    return [
      { key: 'explore' },
      { key: 'chips' },
      ...(canPlay ? [{ key: 'daily' as const }] : []),
      { key: 'continue', items: cont },
      { key: 'shorts', items: lib.shorts.slice(0, 20) },
      ...topicRails,
    ];
  }, [lib, library, prog, canPlay]);

  const renderVideo = useCallback(
    (v: Video) => <VideoCard video={v} width={cardW} onPress={openVideo} progress={progressRatio(prog.byId[v.id])} />,
    [cardW, prog],
  );
  const renderShort = useCallback((v: Video) => <ShortCard video={v} width={shortW} onPress={openVideo} />, [shortW]);

  const renderSection = ({ item }: { item: Section }) => {
    if (item.key === 'explore') {
      // Every category, for a quick jump right below the search bar.
      return (
        <View
          onLayout={visibility.measure('explore')}
          style={{ paddingHorizontal: gutter, paddingTop: isPhone ? 12 : 16, gap: isPhone ? 8 : 10 }}
        >
          <AppText variant="heading">Explore</AppText>
          <View style={[styles.chipWrap, isPhone && { gap: 6 }]}>
            {orderTopics(lib.topics).map((tp) => (
              <TopicChip
                key={tp.name}
                topic={tp.name}
                compact={isPhone}
                onPress={() => router.push(`/topic/${encodeURIComponent(tp.name)}`)}
              />
            ))}
          </View>
        </View>
      );
    }
    if (item.key === 'chips') {
      return (
        <View onLayout={visibility.measure('banner')}>
          <SkyBanner
            topics={orderTopics(lib.topics)}
            scrollY={scrollY}
            motion={{ enabled: motion.enabled, running: motion.running && onScreen.banner }}
            onTopic={(name) => router.push(`/topic/${encodeURIComponent(name)}`)}
          />
        </View>
      );
    }
    if (item.key === 'daily')
      return (
        <View style={{ paddingHorizontal: gutter, paddingTop: isPhone ? 14 : 18, maxWidth: 640 + gutter * 2 }}>
          <DailyPuzzleCard />
        </View>
      );
    if (item.key === 'continue' && 'items' in item)
      return (
        <Rail
          title="Continue watching"
          emoji="⏯️"
          color={t.colors.accents[0]}
          data={item.items}
          keyOf={(v) => v.id}
          renderItem={renderVideo}
          gutter={gutter}
        />
      );
    if (item.key === 'shorts' && 'items' in item)
      return (
        <Rail
          title="Shorts"
          emoji="⚡"
          color={t.colors.accents[1]}
          data={item.items}
          keyOf={(v) => v.id}
          renderItem={renderShort}
          gutter={gutter}
          onSeeAll={() => router.push('/shorts-all')}
        />
      );
    if ('topic' in item && item.shorts) {
      const s = topicStyle(item.topic, t.colors);
      const open = openShortInTopic(item.topic);
      return (
        <Rail
          title={`${item.topic} Shorts`}
          emoji="⚡"
          color={s.color}
          data={item.items}
          keyOf={(v) => v.id}
          renderItem={(v) => <ShortCard video={v} width={shortW} onPress={open} />}
          gutter={gutter}
          onSeeAll={() => router.push(`/topic/${encodeURIComponent(item.topic)}`)}
        />
      );
    }
    if ('topic' in item) {
      const s = topicStyle(item.topic, t.colors);
      return (
        <Rail
          title={item.topic}
          emoji={s.emoji}
          color={s.color}
          data={item.items}
          keyOf={(v) => v.id}
          renderItem={renderVideo}
          gutter={gutter}
          onSeeAll={() => router.push(`/topic/${encodeURIComponent(item.topic)}`)}
        />
      );
    }
    return null;
  };

  // Parallax: the hero moves slower than the page, the objects slower still.
  const heroShift = scrollY.interpolate({ inputRange: [-100, 0, HERO], outputRange: [-50, 0, HERO * 0.45], extrapolateRight: 'clamp' });
  const objectsShift = scrollY.interpolate({ inputRange: [0, HERO], outputRange: [0, HERO * 0.25], extrapolate: 'clamp' });
  const fade = scrollY.interpolate({ inputRange: [0, HERO * 0.7], outputRange: [1, 0], extrapolate: 'clamp' });

  const header = (
    <View style={{ height: HERO + insets.top, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: heroShift }] }]}>
        <LinearGradient
          colors={t.colors.hero as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: objectsShift }] }]}>
          <FloatingObjects running={motion.running && onScreen.hero} enabled={motion.enabled} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.heroContent, { paddingTop: insets.top + 18, opacity: fade }]}>
        <Centered style={{ paddingHorizontal: gutter, gap: 6 }}>
          <View
            style={[
              styles.titleBubble,
              { backgroundColor: t.dark ? 'rgba(20,16,40,0.55)' : 'rgba(255,255,255,0.8)', borderRadius: t.radius.xl },
            ]}
          >
            <RainbowTitle text={APP_CONFIG.name} size={isPhone ? 32 : 40} />
            <AppText muted>{APP_CONFIG.tagline}</AppText>
          </View>
          <View style={styles.heroRow}>
            <PressableScale
              onPress={() => router.push('/search')}
              accessibilityRole="search"
              accessibilityLabel="Search videos"
              style={[styles.search, { backgroundColor: t.colors.surface, borderRadius: t.radius.pill, shadowColor: t.colors.shadow }]}
            >
              <Ionicons name="search" size={20} color={t.colors.primary} />
              <AppText muted numberOfLines={1} style={{ flex: 1 }}>
                Search songs, stories, animals…
              </AppText>
            </PressableScale>
            <View
              style={[styles.timePill, { backgroundColor: t.colors.surface, borderRadius: t.radius.pill }]}
              accessibilityLabel={`${left} minutes left today`}
            >
              <Ionicons name="time" size={18} color={t.colors.accents[3]} />
              <AppText variant="label">{left}m</AppText>
            </View>
          </View>
        </Centered>
      </Animated.View>
    </View>
  );

  return (
    <ScreenBackground>
      <Animated.FlatList
        data={sections}
        keyExtractor={(s) => s.key}
        renderItem={renderSection}
        ListHeaderComponent={header}
        ListFooterComponent={<View style={{ height: 120 }} />}
        onScroll={onScroll}
        scrollEventThrottle={32}
        initialNumToRender={5}
        windowSize={5}
        showsVerticalScrollIndicator={false}
      />
    </ScreenBackground>
  );
}

const progressRatio = (p?: { positionSec: number; durationSec: number }) =>
  p && p.durationSec ? p.positionSec / p.durationSec : undefined;

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

const styles = StyleSheet.create({
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  heroContent: FILL,
  titleBubble: { alignSelf: 'flex-start', paddingHorizontal: 18, paddingVertical: 10 },
  heroRow: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center' },
  search: {
    flex: 1,
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    height: 52,
    shadowOpacity: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  timePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 52 },
});
