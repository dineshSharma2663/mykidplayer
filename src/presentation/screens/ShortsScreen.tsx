import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import type { Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { AppText } from '../components/AppText';
import { EmptyState } from '../components/EmptyState';
import { IconButton } from '../components/IconButton';
import { ScreenBackground } from '../components/ScreenBackground';
import { useStore, useStoreValue } from '../hooks/useStore';
import { usePlaybackTracking } from '../player/usePlaybackTracking';
import { VideoPlayer } from '../player/VideoPlayer';
import { webStyle } from '../motion/webStyle';
import { useTheme } from '../theme/ThemeProvider';
import { videoMenu } from '../videoMenu/videoMenu';

const selectTimesUp = (s: { timesUp: boolean }) => s.timesUp;
/** How far (px) or how fast a swipe must go to change Short. */
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 0.5;
/** A drag shorter than this keeps the Short playing (no pause for small wobbles). */
const PAUSE_AFTER_PX = 30;
/** Wheel / trackpad: a gap this long between two wheel events (by their own timestamps) starts a new swipe. */
const WHEEL_GAP_MS = 250;
/** Wheel / trackpad: never more than one step in this time, however fast the swipe. */
const WHEEL_MIN_STEP_MS = 450;

/**
 * Full-screen vertical Shorts feed.
 *
 * Battery and sound: there is ONE YouTube player for the whole feed. It lies on top of the list.
 * The moment a swipe starts it pauses and fades out (no sound leaks into the next Short).
 * When the list settles on a new Short, the same player loads it (no new player to build).
 */
export function ShortsScreen({ startId, topic, onBack }: { startId?: string; topic?: string; onBack?: () => void } = {}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ start?: string }>();
  const start = startId ?? params.start;
  const { library, screenTime } = useServices();
  const { shorts: allShorts } = useStore(library);
  // Opened from a topic (e.g. Alphabet): swipe through that topic's Shorts only.
  const shorts = useMemo(() => (topic ? allShorts.filter((v) => v.topic === topic) : allShorts), [allShorts, topic]);
  const timesUp = useStoreValue(screenTime, selectTimesUp);
  const focused = useIsFocused();
  const [height, setHeight] = useState(0);
  const listRef = useRef<FlatList<Video>>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);

  // Put the requested Short first so the feed opens on it.
  const items = useMemo(() => {
    const i = start ? shorts.findIndex((v) => v.id === start) : -1;
    return i > 0 ? [...shorts.slice(i), ...shorts.slice(0, i)] : shorts;
  }, [shorts, start]);

  const [active, setActive] = useState(0);
  /** True from the first moment of a swipe until the list has settled on a page. */
  const [moving, setMoving] = useState(false);
  /** Snapping is switched off while we move the list ourselves (finger drag / animated scroll). */
  const [manual, setManual] = useState(false);

  // The list object changes often (a Short's length gets saved, a parent hides a video...).
  // Stay on the same Short; only a feed opened on another Short starts at the top.
  const [shown, setShown] = useState({ items, start });
  if (shown.items !== items) {
    const sameFeed = shown.start === start;
    const currentId = shown.items[active]?.id;
    const keep = sameFeed && currentId ? items.findIndex((v) => v.id === currentId) : -1;
    setShown({ items, start });
    if (!sameFeed) setActive(0);
    else if (keep >= 0) setActive(keep);
    else setActive(Math.min(active, Math.max(0, items.length - 1))); // that Short was hidden: stay nearby
  }

  // Latest values for gesture handlers, which are created once.
  const live = useRef({
    active,
    height,
    count: items.length,
    dragging: false,
    baseDy: 0,
    baseVy: 0,
    target: -1,
  });
  useEffect(() => {
    live.current = { ...live.current, active, height, count: items.length };
  });

  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastY = useRef(0);
  const settle = (i: number) => {
    // Keep the list exactly on the Short that will play (never let them drift apart).
    const h = live.current.height;
    if (Math.abs(lastY.current - i * h) > 1) listRef.current?.scrollToOffset({ offset: i * h, animated: false });
    live.current.target = -1;
    setActive(i);
    setMoving(false);
    setManual(false);
  };
  useEffect(() => () => void (settleTimer.current && clearTimeout(settleTimer.current)), []);

  /** The page we are on, or heading to if a move is still running (so quick swipes add up). */
  const basePage = () => (live.current.target >= 0 ? live.current.target : live.current.active);

  /** Move to page i (clamped). Pauses at once; the player switches when the list settles. */
  const goTo = (i: number) => {
    const { height: h, count } = live.current;
    const target = Math.max(0, Math.min(count - 1, i));
    live.current.target = target;
    if (target !== live.current.active) setMoving(true);
    setManual(true);
    listRef.current?.scrollToOffset({ offset: target * h, animated: true });
    // Arrival is detected in onScroll. Backup in case the browser sends no (more) scroll events.
    if (settleTimer.current) clearTimeout(settleTimer.current);
    const already = Math.abs(lastY.current - target * h) < 2;
    settleTimer.current = setTimeout(() => settle(target), already ? 30 : 900);
  };

  /** The list only moves when we move it (it cannot be scrolled directly). Arrival = reaching the target page. */
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    lastY.current = y;
    const { height: h, dragging, target } = live.current;
    if (!h || dragging || target < 0) return;
    if (Math.abs(y - target * h) < 2) {
      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(() => settle(target), 30);
    }
  };

  // Gesture handlers are made once; they reach the latest goTo through this ref.
  const goRef = useRef(goTo);
  useEffect(() => {
    goRef.current = goTo;
  });

  // Finger / mouse swipe on the video: the list follows the finger, then snaps to one Short.
  const pan = useMemo(
    () =>
      // PanResponder only stores these handlers; refs are read when a gesture happens, not during render.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => {
          const take = Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;
          // PanResponder restarts dy at 0 when it takes over: remember the distance already travelled.
          if (take) live.current = { ...live.current, baseDy: g.dy, baseVy: g.vy };
          return take;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          live.current.dragging = true;
          if (settleTimer.current) clearTimeout(settleTimer.current);
          setManual(true);
        },
        onPanResponderMove: (_, g) => {
          const { height: h, baseDy } = live.current;
          const a = basePage();
          const dy = baseDy + g.dy;
          if (Math.abs(dy) > PAUSE_AFTER_PX) setMoving(true);
          listRef.current?.scrollToOffset({
            offset: Math.max(0, a * h - dy),
            animated: false,
          });
        },
        onPanResponderRelease: (_, g) => {
          live.current.dragging = false;
          const dy = live.current.baseDy + g.dy;
          const vy = Math.abs(g.vy) > Math.abs(live.current.baseVy) ? g.vy : live.current.baseVy;
          const dir = dy < -SWIPE_DISTANCE || vy < -SWIPE_VELOCITY ? 1 : dy > SWIPE_DISTANCE || vy > SWIPE_VELOCITY ? -1 : 0;
          goRef.current(basePage() + dir);
        },
        onPanResponderTerminate: () => {
          live.current.dragging = false;
          goRef.current(basePage());
        },
      }),
    [],
  );

  // Web: mouse wheel / trackpad and arrow keys move one Short at a time.
  useEffect(() => {
    if (Platform.OS !== 'web' || !focused) return;
    const el = rootRef.current as unknown as HTMLElement | null;
    let acc = 0;
    let used = false;
    let lastEventAt = -Infinity;
    let stepAt = -Infinity;
    // Dragging a picture with the mouse starts the browser's image drag, which cancels the swipe.
    // Stop it on the window, before react-native-web's own document listener sees it.
    const noDrag = (e: Event) => {
      if (el && e.target instanceof Node && el.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // One trackpad swipe sends a long stream of wheel events: the finger part, then momentum for 1-2 s.
    // The whole stream is ONE step. A new swipe starts only after a real pause between events,
    // measured with the events' own timestamps (when the fingers moved), not with a timer:
    // a timer can fire late or early while the page is busy loading the next Short.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const t = e.timeStamp;
      if (t - lastEventAt > WHEEL_GAP_MS) {
        used = false;
        acc = 0;
      }
      lastEventAt = t;
      if (used || t - stepAt < WHEEL_MIN_STEP_MS) return;
      acc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; // Firefox mouse wheels report lines
      if (Math.abs(acc) < 40) return;
      goRef.current(basePage() + (acc > 0 ? 1 : -1));
      used = true;
      stepAt = t;
      acc = 0;
    };
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown') goRef.current(basePage() + 1);
      else if (e.key === 'ArrowUp') goRef.current(basePage() - 1);
      else return;
      e.preventDefault();
    };
    el?.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('dragstart', noDrag, true);
    window.addEventListener('keydown', onKey);
    return () => {
      el?.removeEventListener('wheel', onWheel);
      window.removeEventListener('dragstart', noDrag, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [focused]);

  const current = items[active];
  const tracking = usePlaybackTracking(current?.id ?? '');
  const renderItem = useCallback(({ item }: { item: Video }) => <ShortPage video={item} height={height} />, [height]);

  if (!items.length || !current) {
    return (
      <ScreenBackground>
        <EmptyState emoji="⚡" title="No Shorts yet" message="A grown-up can add Shorts in the Parent Zone." />
      </ScreenBackground>
    );
  }

  const frame = [styles.frame, { height, maxWidth: (height * 9) / 16 }];

  return (
    <View ref={rootRef} style={styles.root} onLayout={(e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 ? (
        <>
          {/* Pages: pictures only (cheap). What you see while swiping. */}
          <FlatList
            key={`${start ?? ''}-${height}`}
            ref={listRef}
            data={items}
            keyExtractor={(v) => v.id}
            renderItem={renderItem}
            pagingEnabled={!manual}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            getItemLayout={(_, index) => ({
              length: height,
              offset: height * index,
              index,
            })}
            // Re-created after a resize / rotation: open on the Short that is playing.
            initialScrollIndex={active}
            initialNumToRender={2}
            windowSize={3}
            maxToRenderPerBatch={2}
          />

          {/* The one live player (Shorts always start from the beginning, like YouTube), over the page on screen. Hidden and paused while moving. */}
          <View style={[styles.overlay, { height }, moving && styles.hidden]} {...pan.panHandlers}>
            <View style={frame}>
              {focused ? (
                <VideoPlayer
                  video={current}
                  startAt={0}
                  compact
                  blocked={timesUp}
                  suspended={moving}
                  onEnded={() => goTo(active + 1)}
                  onPrev={active > 0 ? () => goTo(active - 1) : undefined}
                  onNext={active < items.length - 1 ? () => goTo(active + 1) : undefined}
                  {...tracking}
                />
              ) : null}
              <Caption video={current} />
            </View>
          </View>

          {onBack ? (
            <View style={[styles.back, { top: insets.top + 12 }]}>
              <IconButton
                name="arrow-back"
                label="Back to all Shorts"
                onPress={onBack}
                background="rgba(255,255,255,0.9)"
                color={t.colors.primary}
              />
            </View>
          ) : null}
          <View style={styles.side}>
            {current ? (
              <IconButton
                name="ellipsis-vertical"
                label={`More options for ${current.title}`}
                onPress={() => videoMenu.open(current)}
                background="rgba(255,255,255,0.9)"
                color={t.colors.primary}
              />
            ) : null}
            {active > 0 ? (
              <IconButton
                name="chevron-up"
                label="Previous Short"
                onPress={() => goTo(active - 1)}
                background="rgba(255,255,255,0.9)"
                color={t.colors.primary}
              />
            ) : null}
            {active < items.length - 1 ? (
              <IconButton
                name="chevron-down"
                label="Next Short"
                onPress={() => goTo(active + 1)}
                background="rgba(255,255,255,0.9)"
                color={t.colors.primary}
              />
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const ShortPage = memo(function ShortPage({ video, height }: { video: Video; height: number }) {
  return (
    <View style={[styles.page, { height }]}>
      <Image source={{ uri: thumbnailUrl(video.id, 'mq') }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={24} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
      <View style={[styles.frame, { height, maxWidth: (height * 9) / 16 }]}>
        <Image source={{ uri: thumbnailUrl(video.id, 'hq') }} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Caption video={video} />
      </View>
    </View>
  );
});

function Caption({ video }: { video: Video }) {
  return (
    <>
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={styles.shade} pointerEvents="none" />
      <View style={styles.caption} pointerEvents="none">
        <AppText variant="heading" color="#fff" numberOfLines={2}>
          {video.title.replace(/#\S+/g, '').trim()}
        </AppText>
        <AppText variant="caption" color="#ffffffcc">
          {video.channel}
        </AppText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // No text selection, no long-press picture menu (iPhone), which would also cancel a swipe.
  root: {
    flex: 1,
    backgroundColor: '#000',
    ...webStyle({
      userSelect: 'none',
      WebkitTouchCallout: 'none',
      WebkitUserDrag: 'none',
    }),
  },
  page: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  frame: {
    width: '100%',
    aspectRatio: 9 / 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  // touch-action none: the browser (Safari) must not scroll or bounce the page during a swipe; the app handles it.
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    ...webStyle({ touchAction: 'none', overscrollBehavior: 'contain' }),
  },
  hidden: { opacity: 0 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 170 },
  caption: { position: 'absolute', left: 16, right: 72, bottom: 64, gap: 2 },
  side: { position: 'absolute', right: 12, bottom: 120, gap: 12 },
  back: { position: 'absolute', left: 12 },
});
