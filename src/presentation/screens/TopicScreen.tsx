import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import { AppText } from '../components/AppText';
import { Centered } from '../components/Centered';
import { EmptyState } from '../components/EmptyState';
import { IconButton } from '../components/IconButton';
import { Rail } from '../components/Rail';
import { ScreenBackground } from '../components/ScreenBackground';
import { ShortCard } from '../components/ShortCard';
import { VideoGrid } from '../components/VideoGrid';
import { useResponsive } from '../hooks/useResponsive';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { topicStyle } from '../theme/topicStyle';
import { openShortInTopic, openVideo } from './HomeScreen';

const count = (n: number, word: string) => (n ? `${n} ${word}${n === 1 ? '' : 's'}` : '');

export function TopicScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const topic = decodeURIComponent(name ?? '');
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, isPhone } = useResponsive();
  const { library } = useServices();
  const { visible } = useStore(library);
  const videos = useMemo(() => visible.filter((v) => v.topic === topic), [visible, topic]);
  const regular = useMemo(() => videos.filter((v) => v.kind === 'video'), [videos]);
  const shorts = useMemo(() => videos.filter((v) => v.kind === 'short'), [videos]);
  const shortW = isPhone ? 138 : 170;
  const s = topicStyle(topic, t.colors);

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 80 }}>
        <Centered style={{ gap: 16 }}>
          <View style={[styles.head, { paddingHorizontal: gutter }]}>
            <IconButton name="arrow-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <View style={[styles.badge, { backgroundColor: `${s.color}26` }]}>
              <AppText variant="title">{s.emoji}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="title" numberOfLines={2}>
                {topic}
              </AppText>
              <AppText muted>
                {[count(regular.length, 'video'), count(shorts.length, 'Short')].filter(Boolean).join(' · ') || 'Nothing to watch yet'}
              </AppText>
            </View>
          </View>
          {shorts.length ? (
            <Rail
              title="Shorts"
              emoji="⚡"
              color={s.color}
              data={shorts}
              keyOf={(v) => v.id}
              renderItem={(v) => <ShortCard video={v} width={shortW} onPress={openShortInTopic(topic)} />}
              gutter={gutter}
            />
          ) : null}
          {regular.length ? (
            <>
              {shorts.length ? (
                <AppText variant="heading" style={{ paddingHorizontal: gutter }}>
                  🎬 Videos
                </AppText>
              ) : null}
              <VideoGrid videos={regular} onPress={openVideo} />
            </>
          ) : null}
          {!videos.length ? <EmptyState emoji="🫙" title="Nothing here yet" /> : null}
        </Centered>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
