import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { useTheme } from '../theme/ThemeProvider';
import { topicStyle } from '../theme/topicStyle';
import { AppText } from './AppText';
import { MoreButton } from '../videoMenu/MoreButton';
import { PressableScale } from './PressableScale';

export const formatDuration = (s?: number) =>
  s
    ? (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : `${Math.floor(s / 60)}`) +
      `:${String(s % 60).padStart(2, '0')}`
    : '';

function VideoCardBase({
  video,
  width,
  onPress,
  progress,
}: {
  video: Video;
  width: number;
  onPress: (v: Video) => void;
  progress?: number;
}) {
  const t = useTheme();
  const accent = topicStyle(video.topic, t.colors);
  // The ⋮ button sits beside the card, not inside it (a button inside a button is not allowed on the web).
  return (
    <View style={{ width }}>
      <PressableScale
        onPress={() => onPress(video)}
        accessibilityRole="button"
        accessibilityLabel={`Play ${video.title}`}
        style={[styles.card, { width, backgroundColor: t.colors.surface, borderRadius: t.radius.lg, shadowColor: t.colors.shadow }]}
      >
        <View style={[styles.thumbWrap, { borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg }]}>
          <Image
            source={{ uri: thumbnailUrl(video.id, 'hq') }}
            style={styles.thumb}
            contentFit="cover"
            transition={180}
            recyclingKey={video.id}
          />
          {video.durationSec ? (
            <View style={[styles.badge, { borderRadius: t.radius.sm }]}>
              <AppText variant="caption" color="#fff">
                {formatDuration(video.durationSec)}
              </AppText>
            </View>
          ) : null}
          {progress ? (
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, progress * 100)}%`, backgroundColor: accent.color }]} />
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <AppText variant="label" numberOfLines={2} style={styles.title}>
            {video.title}
          </AppText>
          <View style={styles.meta}>
            <AppText variant="caption">{accent.emoji}</AppText>
            <AppText variant="caption" muted numberOfLines={1} style={styles.channel}>
              {video.channel}
            </AppText>
          </View>
        </View>
        <View style={[styles.stripe, { backgroundColor: accent.color }]} />
      </PressableScale>
      <View style={styles.more}>
        <MoreButton video={video} onImage />
      </View>
    </View>
  );
}

export const VideoCard = memo(VideoCardBase);

const styles = StyleSheet.create({
  card: { overflow: 'hidden', shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  thumbWrap: { aspectRatio: 16 / 9, overflow: 'hidden', backgroundColor: '#0002' },
  thumb: { width: '100%', height: '100%' },
  more: { position: 'absolute', top: 6, right: 6 },
  badge: { position: 'absolute', right: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.72)', paddingHorizontal: 6 },
  progressTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, backgroundColor: 'rgba(255,255,255,0.45)' },
  progressFill: { height: 5 },
  body: { padding: 12, paddingBottom: 14, gap: 4 },
  title: { minHeight: 40 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  channel: { flex: 1 },
  stripe: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4 },
});
