import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { isPlayable, type Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { EmptyState } from '../components/EmptyState';
import { IconButton } from '../components/IconButton';
import { ScreenBackground } from '../components/ScreenBackground';
import { TopicChip } from '../components/TopicChip';
import { formatDuration } from '../components/VideoCard';
import { useResponsive } from '../hooks/useResponsive';
import { useStore, useStoreValue } from '../hooks/useStore';
import { usePlaybackTracking } from '../player/usePlaybackTracking';
import { VideoPlayer } from '../player/VideoPlayer';
import { useTheme } from '../theme/ThemeProvider';
import { MoreButton } from '../videoMenu/MoreButton';

const selectTimesUp = (s: { timesUp: boolean }) => s.timesUp;

export function WatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { library, progress, screenTime } = useServices();
  useStore(library);
  const timesUp = useStoreValue(screenTime, selectTimesUp);
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { isDesktop, width, height, landscape, isPhone } = useResponsive();
  const [endedId, setEndedId] = useState<string | null>(null);
  const ended = endedId === id;
  const [replay, setReplay] = useState(0);

  const video = id ? library.get(id) : undefined;
  const queue = useMemo(() => (video ? library.queueFor(video) : []), [library, video]);
  const index = video ? queue.findIndex((v) => v.id === video.id) : -1;
  const prev = index > 0 ? queue[index - 1] : undefined;
  const next = index >= 0 && index < queue.length - 1 ? queue[index + 1] : queue.find((v) => v.id !== video?.id);
  const upNext = useMemo(() => {
    if (index < 0) return queue.slice(0, 12);
    return [...queue.slice(index + 1), ...queue.slice(0, index)].slice(0, 12);
  }, [queue, index]);

  const tracking = usePlaybackTracking(video?.id ?? '');
  const startAt = useMemo(() => (video ? progress.resumeAt(video.id) : 0), [progress, video]);

  if (video?.kind === 'short') return <Redirect href={`/short/${video.id}`} />;
  if (!video || !isPlayable(video)) {
    return (
      <ScreenBackground>
        <View style={[styles.missing, { paddingTop: insets.top + 40 }]}>
          <EmptyState emoji="🙈" title="This video is not available" message="It may have been hidden by a grown-up." />
          <AppButton label="Go home" icon="home" onPress={() => router.replace('/')} />
        </View>
      </ScreenBackground>
    );
  }

  const go = (v?: Video) => v && router.setParams({ id: v.id });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // Phone held sideways: the video fills the screen.
  const immersive = isPhone && landscape;
  const playerWidth = immersive ? Math.min(width, (height * 16) / 9) : isDesktop ? Math.min(width * 0.64, 900) : width;

  const player = (
    <View style={[{ width: playerWidth, aspectRatio: 16 / 9 }, immersive && { alignSelf: 'center' }]}>
      <VideoPlayer
        key={replay}
        video={video}
        startAt={startAt}
        blocked={timesUp}
        onPrev={prev ? () => go(prev) : undefined}
        onNext={next ? () => go(next) : undefined}
        onEnded={() => setEndedId(video.id)}
        {...tracking}
      />
      {ended && next ? (
        <EndCard
          next={next}
          onPlay={() => go(next)}
          onReplay={() => {
            setEndedId(null);
            setReplay((n) => n + 1);
          }}
        />
      ) : null}
    </View>
  );

  const details = (
    <View style={styles.details}>
      <View style={styles.titleRow}>
        <AppText variant="title" style={styles.flex}>
          {video.title}
        </AppText>
        <MoreButton video={video} size={40} />
      </View>
      <View style={styles.metaRow}>
        <AppText muted>{video.channel}</AppText>
        <TopicChip topic={video.topic} onPress={() => router.push(`/topic/${encodeURIComponent(video.topic)}`)} />
      </View>
    </View>
  );

  const list = (
    <View style={styles.list}>
      <AppText variant="heading">Up next</AppText>
      {upNext.map((v) => (
        <UpNextRow key={v.id} video={v} onPress={() => go(v)} />
      ))}
    </View>
  );

  return (
    <ScreenBackground>
      <View style={[styles.top, { paddingTop: immersive ? 0 : insets.top + 8 }]}>
        {!immersive ? (
          <View style={styles.header}>
            <IconButton name="arrow-back" label="Back" onPress={back} />
          </View>
        ) : null}
        {immersive ? (
          <View style={styles.immersive}>
            {player}
            <View style={[styles.floatBack, { top: insets.top + 8 }]}>
              <IconButton name="arrow-back" label="Back" onPress={back} background="rgba(0,0,0,0.4)" color="#fff" />
            </View>
          </View>
        ) : isDesktop ? (
          <ScrollView contentContainerStyle={styles.desktop}>
            <View style={{ width: playerWidth, gap: 16 }}>
              <View style={[styles.playerFrame, { borderRadius: t.radius.lg, shadowColor: t.colors.shadow }]}>{player}</View>
              {details}
            </View>
            <View style={styles.side}>{list}</View>
          </ScrollView>
        ) : (
          <>
            {player}
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 18 }}>
              {details}
              {list}
            </ScrollView>
          </>
        )}
      </View>
    </ScreenBackground>
  );
}

function UpNextRow({ video, onPress }: { video: Video; onPress: () => void }) {
  const t = useTheme();
  // The ⋮ button sits beside the row's button, not inside it.
  return (
    <View style={styles.rowWrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Play ${video.title}`}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: pressed ? t.colors.surfaceAlt : t.colors.surface, borderRadius: t.radius.md },
        ]}
      >
        <Image
          source={{ uri: thumbnailUrl(video.id, 'mq') }}
          style={[styles.rowThumb, { borderRadius: t.radius.sm }]}
          contentFit="cover"
          recyclingKey={video.id}
        />
        <View style={styles.rowText}>
          <AppText variant="label" numberOfLines={2}>
            {video.title}
          </AppText>
          <AppText variant="caption" muted numberOfLines={1}>
            {[video.channel, formatDuration(video.durationSec)].filter(Boolean).join(' · ')}
          </AppText>
        </View>
      </Pressable>
      <View style={styles.rowMore}>
        <MoreButton video={video} />
      </View>
    </View>
  );
}

/** Our own end screen, so YouTube's suggested videos never show. */
function EndCard({ next, onPlay, onReplay }: { next: Video; onPlay: () => void; onReplay: () => void }) {
  const t = useTheme();
  const [left, setLeft] = useState<number>(APP_CONFIG.autoNextSeconds);
  useEffect(() => {
    if (left <= 0) {
      onPlay();
      return;
    }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left, onPlay]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.end, { backgroundColor: t.colors.overlay }]}>
      <AppText variant="label" color="#fff">
        Up next in {left}…
      </AppText>
      <Image source={{ uri: thumbnailUrl(next.id, 'mq') }} style={[styles.endThumb, { borderRadius: t.radius.md }]} contentFit="cover" />
      <AppText variant="label" color="#fff" numberOfLines={2} center style={styles.endTitle}>
        {next.title}
      </AppText>
      <View style={styles.endButtons}>
        <AppButton label="Watch again" icon="refresh" kind="ghost" color="#fff" compact onPress={onReplay} />
        <AppButton label="Play now" icon="play" compact onPress={onPlay} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flex: 1 },
  header: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8 },
  missing: { alignItems: 'center', gap: 12 },
  immersive: { flex: 1, backgroundColor: '#000', justifyContent: 'center' },
  floatBack: { position: 'absolute', left: 12 },
  desktop: { flexDirection: 'row', gap: 28, padding: 28, justifyContent: 'center' },
  playerFrame: { overflow: 'hidden', shadowOpacity: 1, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  side: { width: 360, gap: 10 },
  details: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flex: { flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  list: { gap: 10 },
  rowWrap: { justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 12, padding: 8, paddingRight: 44, alignItems: 'center' },
  rowMore: { position: 'absolute', right: 6 },
  rowThumb: { width: 128, aspectRatio: 16 / 9 },
  rowText: { flex: 1, gap: 2 },
  end: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 },
  endThumb: { width: 160, aspectRatio: 16 / 9 },
  endTitle: { maxWidth: 320 },
  endButtons: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
